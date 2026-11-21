import express from "express";
import {
  createEvent,
  deleteEvent,
  getEventById,
  listEvents,
  subscribe,
  unsubscribe,
  updateEvent,
} from "../Controller/EventController.js";
import { authenticateToken } from "../Middlewares/Auth.js";

const router = express.Router();

router.get("/", listEvents);
router.get("/:id", getEventById);
router.use(authenticateToken);
router.post("/", createEvent);
router.put("/:id", updateEvent);
router.delete("/:id", deleteEvent);
router.post("/:id/subscribe", subscribe);
router.post("/:id/unsubscribe", unsubscribe);

export default router;
