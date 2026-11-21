/**
 * One-way Mongo -> Firestore migration. Run it yourself from backend/:
 *
 *   node scripts/migrate-mongo-to-firestore.mjs --dry-run
 *   node scripts/migrate-mongo-to-firestore.mjs
 *
 * It never deletes Mongo data. It stops when a Mongo user has no matching
 * Firebase Auth account (match by UID, then by email).
 */
import dotenv from "dotenv";
import mongoose from "mongoose";
import { fileURLToPath } from "node:url";

dotenv.config({ path: fileURLToPath(new URL("../.env", import.meta.url)) });

import connectDB from "../Config/Connection.js";
import { getAuth, getFirestore } from "../Config/Firebase.js";
import User from "../Model/User.js";
import Interview from "../Model/Interview.js";
import Sheet from "../Model/Sheet.js";
import Question from "../Model/Question.js";
import Note from "../Model/Notes.js";
import Resume from "../Model/Resume.js";
import GitHubData from "../Model/GitHubData.js";
import LeetCodeData from "../Model/LeetCodeData.js";
import CodeforcesData from "../Model/CodeforcesData.js";

const db = getFirestore();
const dryRun = process.argv.includes("--dry-run");
const BATCH_LIMIT = 450;

const COLLECTIONS = [
  { model: Interview, name: "interviews" },
  { model: Sheet, name: "sheets" },
  { model: Question, name: "questions" },
  { model: Note, name: "notes" },
  { model: Resume, name: "resumes", ownerKeyed: true },
];

const PROFILE_DATA = [
  { model: GitHubData, name: "github" },
  { model: LeetCodeData, name: "leetcode" },
  { model: CodeforcesData, name: "codeforces" },
];

const SKIP_KEYS = new Set(["__v", "password", "fcmTokens"]);

function serialize(value) {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return value;
  if (value._bsontype === "ObjectId") return value.toString();
  if (Array.isArray(value)) return value.map(serialize);
  if (Buffer.isBuffer(value)) return value.toString("base64");
  if (typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([key]) => !SKIP_KEYS.has(key) && !key.startsWith("$"))
        .map(([key, nested]) => [key, serialize(nested)])
    );
  }
  return value;
}

async function firebaseUsersByEmail() {
  const byEmail = new Map();
  let pageToken;
  do {
    const page = await getAuth().listUsers(1000, pageToken);
    for (const record of page.users) {
      if (record.email) byEmail.set(record.email.toLowerCase(), record.uid);
    }
    pageToken = page.pageToken;
  } while (pageToken);
  return byEmail;
}

function makeWriter() {
  let batch = db.batch();
  let pending = 0;
  let written = 0;

  return {
    set(ref, data) {
      batch.set(ref, data, { merge: false });
      pending += 1;
      if (pending >= BATCH_LIMIT) return this.flush();
      return Promise.resolve();
    },
    async flush() {
      if (!pending) return;
      if (!dryRun) await batch.commit();
      written += pending;
      batch = db.batch();
      pending = 0;
    },
    get count() {
      return written + pending;
    },
  };
}

async function migrateUsers(emailToUid, writer) {
  const users = await User.find().lean();
  const mongoIdToUid = new Map();
  let skipped = 0;

  for (const user of users) {
    const uid = user.firebaseUid || emailToUid.get(String(user.email || "").toLowerCase());
    if (!uid) {
      console.warn(`Skip user ${user._id}: no Firebase Auth account for ${user.email}`);
      skipped += 1;
      continue;
    }
    mongoIdToUid.set(String(user._id), uid);

    const data = serialize(user);
    await writer.set(db.doc(`users/${uid}`), {
      ...data,
      _id: uid,
      firebaseUid: uid,
      legacyMongoId: String(user._id),
    });

    for (const token of Array.isArray(user.fcmTokens) ? user.fcmTokens : []) {
      await writer.set(db.doc(`users/${uid}/private/tokens/${token}`), {
        token,
        legacy: true,
      });
    }
  }

  return { mongoIdToUid, skipped };
}

async function migrateCollection(model, name, mongoIdToUid, writer, ownerKeyed = false) {
  const docs = await model.find().lean();
  let remapped = 0;

  for (const doc of docs) {
    const legacyId = String(doc._id);
    const data = serialize(doc);
    const ownerId = data.userId || data.authorId || data.user;
    const ownerUid = mongoIdToUid.get(String(ownerId));
    let targetId = legacyId;

    if (ownerUid) {
      data.ownerUid = ownerUid;
      data.authorUid = ownerUid;
      if (ownerKeyed) {
        data.userId = ownerUid;
        targetId = ownerUid;
      } else {
        delete data.userId;
        delete data.authorId;
      }
      remapped += 1;
    }
    await writer.set(db.doc(`${name}/${targetId}`), {
      ...data,
      _id: targetId,
      legacyMongoId: legacyId,
    });
  }

  return { count: docs.length, remapped };
}

async function migratePlatformData(model, name, mongoIdToUid, writer) {
  const docs = await model.find().lean();
  let remapped = 0;

  for (const doc of docs) {
    const uid = mongoIdToUid.get(String(doc.userId));
    if (!uid) continue;
    remapped += 1;
    await writer.set(db.doc(`platformData/${uid}/${name}`), serialize(doc));
  }

  return { count: docs.length, remapped };
}

async function main() {
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is required in backend/.env");
  if (!(await connectDB(process.env.MONGODB_URI))) {
    throw new Error("Could not connect to MongoDB");
  }

  console.log(dryRun ? "Dry run: no Firestore writes." : "Migration starting.");
  const emailToUid = await firebaseUsersByEmail();
  const writer = makeWriter();

  const users = await migrateUsers(emailToUid, writer);
  console.log(`Users: ${users.skipped} skipped, ${writer.count} documents queued.`);

  for (const { model, name, ownerKeyed } of COLLECTIONS) {
    const result = await migrateCollection(
      model,
      name,
      users.mongoIdToUid,
      writer,
      Boolean(ownerKeyed)
    );
    console.log(`${name}: ${result.count} source docs, ${result.remapped} owner IDs remapped.`);
  }
  for (const { model, name } of PROFILE_DATA) {
    const result = await migratePlatformData(model, name, users.mongoIdToUid, writer);
    console.log(`platformData/${name}: ${result.count} source docs, ${result.remapped} remapped.`);
  }

  await writer.flush();
  console.log(`${dryRun ? "Would write" : "Wrote"} ${writer.count} Firestore documents.`);
}

main()
  .then(async () => {
    await mongoose.disconnect();
  })
  .catch(async (error) => {
    console.error("Migration failed:", error.message);
    await mongoose.disconnect();
    process.exitCode = 1;
  });
