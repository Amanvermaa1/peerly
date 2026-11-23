import fs from "node:fs";
import path from "node:path";
import admin from "firebase-admin";

export function assertCredentialSource() {
  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) return;

  const credentialPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (!credentialPath) {
    throw new Error(
      "Firebase Admin credential missing. Set FIREBASE_SERVICE_ACCOUNT_JSON or GOOGLE_APPLICATION_CREDENTIALS in backend/.env."
    );
  }
  if (!fs.existsSync(credentialPath)) {
    throw new Error(
      "GOOGLE_APPLICATION_CREDENTIALS points to a missing file. Put the Firebase service account JSON there or update backend/.env."
    );
  }
}

let app;

function getApp() {
  if (app) return app;
  if (admin.apps.length) {
    app = admin.app();
    return app;
  }

  assertCredentialSource();

  const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (serviceAccountJson) {
    let serviceAccount;
    try {
      serviceAccount = JSON.parse(serviceAccountJson);
    } catch {
      throw new Error(
        "FIREBASE_SERVICE_ACCOUNT_JSON is not valid JSON. Check backend/.env."
      );
    }
    app = admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      projectId: serviceAccount.project_id,
      storageBucket:
        process.env.FIREBASE_STORAGE_BUCKET ||
        (serviceAccount.project_id ? `${serviceAccount.project_id}.firebasestorage.app` : undefined),
    });
    return app;
  }

  const credentialPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (credentialPath && fs.existsSync(credentialPath)) {
    let serviceAccount;
    try {
      serviceAccount = JSON.parse(fs.readFileSync(credentialPath, "utf8"));
    } catch {
      throw new Error(`Failed to parse Firebase service account JSON at ${credentialPath}`);
    }
    app = admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      projectId: serviceAccount.project_id,
      storageBucket:
        process.env.FIREBASE_STORAGE_BUCKET ||
        (serviceAccount.project_id ? `${serviceAccount.project_id}.firebasestorage.app` : undefined),
    });
    return app;
  }

  // GOOGLE_APPLICATION_CREDENTIALS is handled by Application Default Credentials.
  app = admin.initializeApp();
  return app;
}

export function getFirestore() {
  return getApp().firestore();
}

export function getAuth() {
  return getApp().auth();
}

export function getBucket(bucketName) {
  return getApp().storage().bucket(bucketName);
}

export function getMessaging() {
  return getApp().messaging();
}

export const firebaseConfigured = Boolean(
  process.env.FIREBASE_SERVICE_ACCOUNT_JSON || process.env.GOOGLE_APPLICATION_CREDENTIALS
);
