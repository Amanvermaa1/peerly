import axios from "axios";
import { getToken, onMessage } from "firebase/messaging";
import { getFirebaseMessaging } from "./firebase";

const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:4000").replace(/\/$/, "");
const VAPID_KEY = import.meta.env.VITE_FIREBASE_VAPID_KEY;
const TOKEN_STORAGE_KEY = "peerly-fcm-token";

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

export function isPushConfigured() {
  if (!VAPID_KEY || VAPID_KEY.startsWith("your-")) return false;
  try {
    const base64 = VAPID_KEY.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    return atob(padded).length === 65;
  } catch {
    return false;
  }
}

async function registerServiceWorker() {
  const query = new URLSearchParams(PUBLIC_CONFIG).toString();
  return navigator.serviceWorker.register(`/firebase-messaging-sw.js?${query}`);
}

/** Ask for permission, get an FCM token and store it on the Express user. */
export async function enablePushNotifications() {
  if (!isPushSupported() || !isPushConfigured()) {
    return { enabled: false, reason: "unsupported" };
  }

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
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
    return { enabled: true, token };
  } catch (error) {
    console.error("Push setup failed:", error);
    return { enabled: false, reason: "error" };
  }
}

export async function disablePushNotifications() {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (!token) return;

  try {
    await axios.delete(`${API_BASE}/api/notifications/token`, {
      data: { token },
    });
    localStorage.removeItem(TOKEN_STORAGE_KEY);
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
