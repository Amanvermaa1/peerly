import { FieldValue } from "firebase-admin/firestore";
import { getFirestore } from "../Config/Firebase.js";

const getDb = () => getFirestore();

// Firestore Timestamps are not JSON-serializable. Convert them to Dates so the
// existing API keeps returning ISO strings for createdAt/updatedAt.
function normalize(value) {
  if (value && typeof value.toDate === "function") return value.toDate();
  if (Array.isArray(value)) return value.map(normalize);
  if (value && value.constructor === Object) {
    return Object.fromEntries(
      Object.entries(value).map(([key, nested]) => [key, normalize(nested)])
    );
  }
  return value;
}

function fromSnapshot(snapshot) {
  if (!snapshot.exists) return null;
  return { ...normalize(snapshot.data()), _id: snapshot.id };
}

export const getDocument = async (path) => {
  if (!path) return null;
  return fromSnapshot(await getDb().doc(path).get());
};

export const getOwnedDocument = async (collectionPath, id, ownerUid) => {
  if (!id || !ownerUid) return null;
  const value = await getDocument(`${collectionPath}/${id}`);
  return value?.ownerUid === ownerUid ? value : null;
};

export const listDocuments = async (
  path,
  { where: filters = [], orderBy: ordering = [], max } = {}
) => {
  let query = getDb().collection(path);
  for (const [field, operator, value] of filters) {
    query = query.where(field, operator, value);
  }
  for (const [field, direction] of ordering) {
    query = query.orderBy(field, direction);
  }
  if (max) query = query.limit(max);
  const snapshot = await query.get();
  return snapshot.docs.map(fromSnapshot);
};

export const createDocument = async (path, data) => {
  const ref = await getDb().collection(path).add({
    ...data,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });
  return getDocument(`${path}/${ref.id}`);
};

export const createDocumentWithId = async (path, id, data) => {
  const ref = getDb().doc(`${path}/${id}`);
  await ref.create({
    ...data,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });
  return getDocument(`${path}/${id}`);
};

export const setDocument = async (path, id, data, { merge = true } = {}) => {
  const ref = getDb().doc(`${path}/${id}`);
  await ref.set(
    { ...data, updatedAt: FieldValue.serverTimestamp() },
    { merge }
  );
  return getDocument(`${path}/${id}`);
};

export const updateDocument = async (path, id, data) => {
  const ref = getDb().doc(`${path}/${id}`);
  await ref.update({ ...data, updatedAt: FieldValue.serverTimestamp() });
  return getDocument(`${path}/${id}`);
};

export const deleteDocument = async (path, id) => getDb().doc(`${path}/${id}`).delete();

export const serverTimestamp = () => FieldValue.serverTimestamp();
export { FieldValue };
