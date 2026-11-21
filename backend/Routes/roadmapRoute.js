import express from "express";
import { authenticateToken } from "../Middlewares/Auth.js";
import {
  generateRoadmap,
  getRoadmaps,
  getRoadmapById,
  updateRoadmapProgress,
  deleteRoadmap,
} from "../Controller/roadmapController.js";

const router = express.Router();

router.use(authenticateToken);

router.post("/roadmap", generateRoadmap);
router.get("/roadmap", getRoadmaps);
router.get("/roadmap/:id", getRoadmapById);
router.patch("/roadmap/:id/progress", updateRoadmapProgress);
router.delete("/roadmap/:id", deleteRoadmap);

export default router;
