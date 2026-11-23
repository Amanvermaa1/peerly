import {
  createDocument,
  deleteDocument,
  getDocument,
  getOwnedDocument,
  listDocuments,
  updateDocument,
} from "../Services/Firestore.js";

const COLLECTION = "events";

const cleanString = (value, max) =>
  typeof value === "string" && value.trim() ? value.trim().slice(0, max) : "";

const parseDate = (value) => {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const toggleSubscription = async (req, res, subscribe) => {
  try {
    const event = await getDocument(`${COLLECTION}/${req.params.id}`);
    if (!event) return res.status(404).json({ message: "Event not found" });

    const subscribers = Array.isArray(event.subscribers) ? [...event.subscribers] : [];
    const index = subscribers.indexOf(req.user.uid);
    if (subscribe && index === -1) subscribers.push(req.user.uid);
    if (!subscribe && index !== -1) subscribers.splice(index, 1);

    await updateDocument(COLLECTION, req.params.id, { subscribers });
    return res.status(200).json({
      message: subscribe ? "Reminder enabled" : "Reminder disabled",
      subscribed: subscribe,
    });
  } catch (error) {
    console.error("Error updating subscription:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

const eventTime = (event) => {
  const value = event?.startAt;
  const time = value instanceof Date ? value.getTime() : new Date(value || "").getTime();
  return Number.isNaN(time) ? 0 : time;
};

export const listEvents = async (req, res) => {
  try {
    const upcoming = req.query.upcoming === "true";
    let events = await listDocuments(COLLECTION, { max: 100 });

    if (upcoming) {
      const now = Date.now();
      events = events.filter((event) => eventTime(event) >= now);
      events.sort((a, b) => eventTime(a) - eventTime(b));
    } else {
      events.sort((a, b) => eventTime(b) - eventTime(a));
    }

    return res.status(200).json(events);
  } catch (error) {
    console.error("Error listing events:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const getEventById = async (req, res) => {
  try {
    const event = await getDocument(`${COLLECTION}/${req.params.id}`);
    if (!event) return res.status(404).json({ message: "Event not found" });
    return res.status(200).json(event);
  } catch (error) {
    console.error("Error fetching event:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const createEvent = async (req, res) => {
  try {
    const body = req.body || {};
    const title = cleanString(body.title, 150);
    const startAt = parseDate(body.startAt);
    const endAt = parseDate(body.endAt);
    const registrationDeadline = parseDate(body.registrationDeadline);

    if (!title || !startAt || !endAt || endAt < startAt) {
      return res.status(400).json({
        message: "title, valid startAt and endAt after startAt are required",
      });
    }
    if (registrationDeadline && registrationDeadline > startAt) {
      return res
        .status(400)
        .json({ message: "registrationDeadline must be before the event" });
    }

    const event = await createDocument(COLLECTION, {
      title,
      description: cleanString(body.description, 2000),
      startAt,
      endAt,
      registrationDeadline,
      location: cleanString(body.location, 150),
      category: cleanString(body.category, 60),
      url: cleanString(body.url, 500),
      ownerUid: req.user.uid,
      createdBy: req.user.name || req.user.email || "Peerly member",
      subscribers: [],
    });
    return res.status(201).json(event);
  } catch (error) {
    console.error("Error creating event:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const updateEvent = async (req, res) => {
  try {
    const event = await getOwnedDocument(COLLECTION, req.params.id, req.user.uid);
    if (!event) {
      return res.status(404).json({ message: "Event not found or unauthorized" });
    }

    const body = req.body || {};
    const updates = {};
    if (body.title !== undefined) updates.title = cleanString(body.title, 150);
    if (body.description !== undefined) {
      updates.description = cleanString(body.description, 2000);
    }
    if (body.startAt !== undefined) updates.startAt = parseDate(body.startAt);
    if (body.endAt !== undefined) updates.endAt = parseDate(body.endAt);
    if (body.registrationDeadline !== undefined) {
      updates.registrationDeadline = parseDate(body.registrationDeadline);
    }
    if (body.location !== undefined) updates.location = cleanString(body.location, 150);
    if (body.category !== undefined) updates.category = cleanString(body.category, 60);
    if (body.url !== undefined) updates.url = cleanString(body.url, 500);

    if (
      Object.values(updates).some((value) => value === null || value === "") ||
      (updates.startAt && updates.endAt && updates.endAt < updates.startAt)
    ) {
      return res.status(400).json({ message: "Invalid event fields" });
    }

    return res.status(200).json(
      await updateDocument(COLLECTION, req.params.id, updates)
    );
  } catch (error) {
    console.error("Error updating event:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const deleteEvent = async (req, res) => {
  try {
    const event = await getOwnedDocument(COLLECTION, req.params.id, req.user.uid);
    if (!event) {
      return res.status(404).json({ message: "Event not found or unauthorized" });
    }
    await deleteDocument(COLLECTION, req.params.id);
    return res.status(200).json({ message: "Event deleted successfully" });
  } catch (error) {
    console.error("Error deleting event:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const subscribe = (req, res) => toggleSubscription(req, res, true);
export const unsubscribe = (req, res) => toggleSubscription(req, res, false);
