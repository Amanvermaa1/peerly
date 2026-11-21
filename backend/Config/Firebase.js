import admin from "firebase-admin";

function initializeFirebase() {
  if (admin.apps.length) return admin.app();

  const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (serviceAccountJson) {
    let serviceAccount;
    try {
      serviceAccount = JSON.parse(serviceAccountJson);
    } catch (error) {
      throw new Error(
        "FIREBASE_SERVICE_ACCOUNT_JSON is not valid JSON. Check backend/.env."
      );
    }
    return admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
  }

  // GOOGLE_APPLICATION_CREDENTIALS is handled by Application Default Credentials.
  return admin.initializeApp();
}

const app = initializeFirebase();

export function getFirestore() {
  return app.firestore();
}

export function getAuth() {
  return app.auth();
}

export function getBucket(bucketName) {
  return app.storage().bucket(bucketName);
}

export function getMessaging() {
  return app.messaging();
}

export const firebaseApp = app;
export const firebaseConfigured = Boolean(
  process.env.FIREBASE_SERVICE_ACCOUNT_JSON || process.env.GOOGLE_APPLICATION_CREDENTIALS
);

export default app;
