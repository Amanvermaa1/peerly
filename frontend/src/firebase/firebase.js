import { initializeApp } from "firebase/app";
import { getFirestore, collection } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getAuth } from "firebase/auth";
import { getMessaging, isSupported } from "firebase/messaging";

const app = initializeApp({
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
});

export const auth = getAuth(app);
export const db = getFirestore(app);
export const imageDb = getStorage(app);

export const moviesRef = collection(db, "movies");
export const reviewsRef = collection(db, "reviews");
export const groupsRef = collection(db, "groups");

export const getGroupMessagesRef = (groupId) =>
  collection(db, "groups", groupId, "messages");

export async function getFirebaseMessaging() {
  if (!(await isSupported())) return null;
  return getMessaging(app);
}

export { app };
export default app;
