import express from "express";
import {
  createInterview,
  deleteInterviewById,
  getInterviewById,
  getUserInterviews,
  handleStoreConfidence,
  resetInterview,
  storeUserAnswer,
} from "../Controller/interviewController.js";
import { authenticateToken } from "../Middlewares/Auth.js";

const router = express.Router();

router.use(authenticateToken);

router.post("/create", createInterview);
router.get("/get/:interviewId", getInterviewById);
router.get("/getUserInterviews", getUserInterviews);
router.post("/:interviewId/reset", resetInterview);
// Compatibility alias used by older clients.
router.post("/reset/:interviewId", resetInterview);
router.post("/:interviewId/submitAns", storeUserAnswer);
router.post("/expression", handleStoreConfidence);
router.delete("/interview/:interviewId", deleteInterviewById);

export default router;
