import express from "express";
import {
  addFeedback,
  createProject,
  deleteProject,
  getProjectById,
  listProjects,
} from "../Controller/ProjectController.js";
import { authenticateToken } from "../Middlewares/Auth.js";

const router = express.Router();

router.get("/", listProjects);
router.get("/:id", getProjectById);
router.use(authenticateToken);
router.post("/", createProject);
router.post("/:id/feedback", addFeedback);
router.delete("/:id", deleteProject);

export default router;
