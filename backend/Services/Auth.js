import { getAuth } from "../Config/Firebase.js";
import { getDocument, setDocument } from "./Firestore.js";

/** Verify a Firebase ID token and return its claims. */
export async function getUser(token) {
  if (!token) return null;
  try {
    const decoded = await getAuth().verifyIdToken(token);
    return {
      uid: decoded.uid,
      email: decoded.email,
      name: decoded.name,
    };
  } catch (error) {
    console.error("Firebase token verification failed:", error?.code || error.message);
    return null;
  }
}

/**
 * Ensure the Firestore profile exists, then return the request user shape.
 * `id` stays an alias of the Firebase UID so existing clients keep working.
 */
export async function resolveUser(token) {
  const claims = await getUser(token);
  if (!claims?.uid || !claims.email) return null;

  const path = `users/${claims.uid}`;
  const existing = await getDocument(path);
  if (!existing) {
    await setDocument("users", claims.uid, {
      email: claims.email,
      name: claims.name || claims.email.split("@")[0],
      platforms: {},
      sheets: [],
      roadmaps: [],
    });
  }

  const name = existing?.name || claims.name || claims.email.split("@")[0];
  return {
    id: claims.uid,
    uid: claims.uid,
    email: existing?.email || claims.email,
    name,
  };
}
