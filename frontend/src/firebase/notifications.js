import axios from "axios";
import { getToken, onMessage } from "firebase/messaging";
import { getFirebaseMessaging } from "./firebase";

const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:4000").replace(/\/$/, "");
const VAPID_KEY = import.meta.env.VITE_FIREBASE_VAPID_KEY;

const PUBLIC_CONFIG = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export function isPushSupported() {
  return (
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "Notification" in window
  );
}

async function registerServiceWorker() {
  const query = new URLSearchParams(PUBLIC_CONFIG).toString();
  return navigator.serviceWorker.register(`/firebase-messaging-sw.js?${query}`);
}

/** Ask for permission, get an FCM token and store it on the Express user. */
export async function enablePushNotifications() {
  if (!isPushSupported() || !VAPID_KEY) return { enabled: false, reason: "unsupported" };

  const permission = await Notification.requestPermission();
  if (permission !== "granted") return { enabled: false, reason: "denied" };

  const messaging = await getFirebaseMessaging();
  if (!messaging) return { enabled: false, reason: "unsupported" };

  try {
    const registration = await registerServiceWorker();
    const token = await getToken(messaging, {
      vapidKey: VAPID_KEY,
      serviceWorkerRegistration: registration,
    });
    if (!token) return { enabled: false, reason: "no-token" };

    await axios.post(`${API_BASE}/api/notifications/token`, { token });
    return { enabled: true, token };
  } catch (error) {
    console.error("Push setup failed:", error);
    return { enabled: false, reason: "error" };
  }
}

export async function disablePushNotifications() {
  if (!isPushSupported() || !VAPID_KEY) return;

  const messaging = await getFirebaseMessaging();
  const registration = await navigator.serviceWorker.getRegistration();
  if (!messaging || !registration) return;

  try {
    const token = await getToken(messaging, {
      vapidKey: VAPID_KEY,
      serviceWorkerRegistration: registration,
    });
    if (token) {
      await axios.delete(`${API_BASE}/api/notifications/token`, {
        data: { token },
      });
    }
  } catch (error) {
    console.error("Push teardown failed:", error);
  }
}

/** Subscribe to messages received while the tab is open. */
export function onForegroundNotification(handler) {
  let unsubscribe = () => {};
  getFirebaseMessaging().then((messaging) => {
    if (messaging) unsubscribe = onMessage(messaging, handler);
  });
  return () => unsubscribe();
}
