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

router.post("/", generateRoadmap);
router.get("/", getRoadmaps);

// Legacy /api/create/roadmap clients still resolve through this router.
router.post("/roadmap", generateRoadmap);
router.get("/roadmap", getRoadmaps);
router.get("/roadmap/:id", getRoadmapById);
router.patch("/roadmap/:id/progress", updateRoadmapProgress);
router.delete("/roadmap/:id", deleteRoadmap);

router.get("/:id", getRoadmapById);
router.patch("/:id/progress", updateRoadmapProgress);
router.delete("/:id", deleteRoadmap);

export default router;
