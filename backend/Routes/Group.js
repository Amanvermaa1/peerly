import express from "express";
import {
  getMembers,
  getMessages,
  joinGroup,
  leaveGroup,
  listGroups,
  sendMessage,
} from "../Controller/GroupController.js";
import { authenticateToken } from "../Middlewares/Auth.js";

const router = express.Router();

router.use(authenticateToken);

router.get("/", listGroups);
router.post("/:id/join", joinGroup);
router.post("/:id/leave", leaveGroup);
router.get("/:id/members", getMembers);
router.get("/:id/messages", getMessages);
router.post("/:id/messages", sendMessage);

export default router;
