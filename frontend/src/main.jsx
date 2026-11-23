import ReactDOM from "react-dom/client";
import "./index.css";
import App from "./App";
import { initializeAuth } from "./Features/Auth/authInit";
import { store } from "./App/Store";

const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY;
if ("serviceWorker" in navigator && vapidKey && !vapidKey.startsWith("your-")) {
  const query = new URLSearchParams({
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
  }).toString();
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register(`/firebase-messaging-sw.js?${query}`)
      .catch((error) => console.error("Service worker registration failed:", error));
  });
}

const render = () => {
  ReactDOM.createRoot(document.getElementById("root")).render(<App />);
};

initializeAuth(store.dispatch).finally(render);
