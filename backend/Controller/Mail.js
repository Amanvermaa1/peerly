import axios from "axios";
import nodemailer from "nodemailer";
import cron from "node-cron";
import { listDocuments } from "../Services/Firestore.js";

const CONTEST_CALENDAR_URL =
  "https://node.codolio.com/api/contest-calendar/v1/all/get-upcoming-contests";
const REQUEST_TIMEOUT = 10000;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

let transporter = null;
let scheduledTask = null;

/** Lazily create the transporter so importing this module is always safe. */
const getTransporter = () => {
  if (transporter) return transporter;

  const { MAIL_HOST, MAIL_PORT, MAIL_USER, MAIL_PASSWORD } = process.env;
  if (!MAIL_HOST || !MAIL_USER || !MAIL_PASSWORD) {
    console.warn("Email reminders are not configured (MAIL_HOST/MAIL_USER/MAIL_PASSWORD missing).");
    return null;
  }

  const port = Number(MAIL_PORT) || 587;
  transporter = nodemailer.createTransport({
    host: MAIL_HOST,
    port,
    secure: port === 465,
    auth: { user: MAIL_USER, pass: MAIL_PASSWORD },
  });
  return transporter;
};

const sendEmail = async (email, contest, mailer) => {
  if (!email) {
    console.warn(`Skipping reminder for contest "${contest.contestName}": no email.`);
    return;
  }

  const from = process.env.MAIL_FROM || process.env.MAIL_USER;
  const mailOptions = {
    from: `"Peerly" <${from}>`,
    to: email,
    subject: `Reminder: ${contest.contestName} is happening tomorrow!`,
    text: `Hello,\n\nDon't forget about the upcoming contest!\n\n📅 Contest Name: ${contest.contestName}\n⏰ Starts At: ${new Date(contest.contestStartDate).toLocaleString()}\n🔗 Link: ${contest.contestUrl}\n\nGood Luck!`,
  };

  try {
    await mailer.sendMail(mailOptions);
    console.log(`Reminder email sent to ${email} for ${contest.contestName}`);
  } catch (error) {
    console.error(`Failed to send email to ${email}:`, error?.message);
  }
};

/** Compare calendar dates using UTC day keys (no local-time drift). */
const utcDayKey = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
};

const checkAndSendEmails = async () => {
  const mailer = getTransporter();
  if (!mailer) return;

  try {
    const users = (await listDocuments("users")).filter((user) => user.email);
    if (!users || users.length === 0) {
      console.log("No users found to send emails.");
      return;
    }

    const response = await axios.get(CONTEST_CALENDAR_URL, {
      timeout: REQUEST_TIMEOUT,
    });
    const contests = response.data?.data;
    if (!Array.isArray(contests)) {
      throw new Error("Unexpected contest calendar response");
    }

    const tomorrowUTC = utcDayKey(Date.now()) + MS_PER_DAY;
    const recipients = users.filter((user) => user.email);

    for (const contest of contests) {
      const contestDay = utcDayKey(contest.contestStartDate);
      if (contestDay === null || contestDay !== tomorrowUTC) continue;

      await Promise.allSettled(
        recipients.map((user) => sendEmail(user.email, contest, mailer))
      );
    }
  } catch (error) {
    console.error("Error fetching contests or sending emails:", error?.message);
  }
};

/** Register the daily cron job only when explicitly enabled. */
const startMailScheduler = () => {
  if (process.env.ENABLE_EMAIL_REMINDERS !== "true") return null;
  if (scheduledTask) return scheduledTask;

  const schedule = process.env.REMINDER_SCHEDULE || "0 9 * * *";
  scheduledTask = cron.schedule(schedule, () => {
    checkAndSendEmails().catch((error) =>
      console.error("Scheduled reminder failed:", error?.message)
    );
  });
  console.log(`Email scheduler is running (${schedule}).`);
  return scheduledTask;
};

export { checkAndSendEmails, startMailScheduler };
