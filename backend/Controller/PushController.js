import cron from "node-cron";
import { firebaseConfigured, getMessaging } from "../Config/Firebase.js";
import {
  createDocumentWithId,
  deleteDocument,
  listDocuments,
  setDocument,
  serverTimestamp,
} from "../Services/Firestore.js";

const USERS = "users";
const EVENTS = "events";
const LOG = "notificationLog";
const BATCH_SIZE = 500;
const WINDOW_MS = 24 * 60 * 60 * 1000;
const tokensPath = (uid) => `${USERS}/${uid}/private/tokens`;

export const saveToken = async (req, res) => {
  const token = String(req.body?.token || "").trim();
  if (!token || token.length > 512) {
    return res.status(400).json({ message: "Valid token is required" });
  }
  try {
    await setDocument(
      tokensPath(req.user.uid),
      token,
      { token, createdAt: serverTimestamp() },
      { merge: false }
    );
    return res.status(204).send();
  } catch (error) {
    console.error("Failed to store push token:", error.message);
    return res.status(500).json({ message: "Could not store push token" });
  }
};

export const deleteToken = async (req, res) => {
  const token = String(req.body?.token || "").trim();
  if (!token) return res.status(400).json({ message: "Token is required" });
  try {
    await deleteDocument(tokensPath(req.user.uid), token);
    return res.status(204).send();
  } catch (error) {
    console.error("Failed to remove push token:", error.message);
    return res.status(500).json({ message: "Could not remove push token" });
  }
};

const dayKey = (date) => date.toISOString().slice(0, 10);

/** Send deadline reminders once per event/user/day. Safe across replicas. */
export const sendDeadlineReminders = async () => {
  if (!firebaseConfigured) return { sent: 0, skipped: "not-configured" };

  const now = new Date();
  const until = new Date(now.getTime() + WINDOW_MS);
  const events = await listDocuments(EVENTS, {
    where: [
      ["registrationDeadline", ">=", now],
      ["registrationDeadline", "<=", until],
    ],
    max: 100,
  });

  let sent = 0;
  for (const event of events) {
    const subscribers = Array.isArray(event.subscribers) ? event.subscribers : [];
    const deadline = event.registrationDeadline?.toDate?.()
      ? event.registrationDeadline.toDate()
      : new Date(event.registrationDeadline);

    for (const uid of subscribers) {
      const logId = `${event._id}_${uid}_${dayKey(deadline)}`;
      try {
        // create() fails if another replica already claimed this reminder.
        await createDocumentWithId(LOG, logId, {
          eventId: event._id,
          uid,
          day: dayKey(deadline),
        });
      } catch {
        continue;
      }

      const tokens = await listDocuments(tokensPath(uid), { max: 500 });
      const values = tokens.map((item) => item.token).filter(Boolean);
      if (!values.length) continue;

      for (let offset = 0; offset < values.length; offset += BATCH_SIZE) {
        const batch = values.slice(offset, offset + BATCH_SIZE);
        try {
          const response = await getMessaging().sendEachForMulticast({
            tokens: batch,
            notification: {
              title: "Registration deadline",
              body: `${event.title} closes soon.`,
            },
            data: { eventId: event._id, type: "event-deadline" },
          });
          sent += response.successCount;
          response.responses.forEach((result, index) => {
            if (!result.success && result.error?.code === "messaging/registration-token-not-registered") {
              deleteDocument(tokensPath(uid), batch[index]).catch((error) =>
                console.error("Failed to prune push token:", error.message)
              );
            }
          });
        } catch (error) {
          console.error("Push send failed:", error.message);
        }
      }
    }
  }
  return { sent };
};

let schedulerStarted = false;

export function startPushScheduler() {
  if (schedulerStarted || process.env.ENABLE_PUSH_REMINDERS !== "true") return;
  if (!firebaseConfigured) {
    console.warn("Push reminders enabled but Firebase credentials are missing.");
    return;
  }
  schedulerStarted = true;
  cron.schedule("*/15 * * * *", () => {
    sendDeadlineReminders().catch((error) =>
      console.error("Push scheduler failed:", error.message)
    );
  });
  console.log("Push reminder scheduler started");
}
