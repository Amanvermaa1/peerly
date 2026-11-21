import { getMessaging } from "../Config/Firebase.js";
import { deleteDocument, listDocuments } from "./Firestore.js";

const tokensPath = (uid) => `users/${uid}/private/tokens`;

/** Send a push notification to every registered device of one Firebase user. */
export async function sendPushToUser(uid, { title, body, data = {} }) {
  const tokens = (await listDocuments(tokensPath(uid), { max: 500 }))
    .map((item) => item.token)
    .filter(Boolean);
  if (!tokens.length) return { sent: 0, failedTokens: [] };

  const response = await getMessaging().sendEachForMulticast({
    tokens,
    notification: { title, body },
    data,
  });

  const failedTokens = response.responses
    .map((result, index) => (result.success ? null : tokens[index]))
    .filter(Boolean);

  await Promise.all(
    failedTokens.map((token) =>
      deleteDocument(tokensPath(uid), token).catch((error) =>
        console.error("Failed to prune push token:", error.message)
      )
    )
  );

  return { sent: response.successCount, failedTokens };
}
