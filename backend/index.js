import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, ".env") });
dotenv.config();

import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

import { getFirestore } from "./Config/Firebase.js";
import UserRouter from "./Routes/User.js";
import SheetRouter from "./Routes/Sheet.js";
import NoteRouter from "./Routes/Note.js";
import ProfileRouter from "./Routes/Profile.js";
import AIInterview from "./Routes/interviewRoutes.js";
import AnalyzeResume from "./Routes/ResumeAnalyze.js";
import CreateRoadmap from "./Routes/roadmapRoute.js";
import openSourceRoutes from "./Routes/openSourceRoutes.js";
import leaderboardRoutes from "./Routes/leaderboardRoutes.js";
import ActivityRouter from "./Routes/Activity.js";
import NotificationRouter from "./Routes/Notification.js";
import GroupRouter from "./Routes/Group.js";
import ProjectRouter from "./Routes/Project.js";
import EventRouter from "./Routes/Event.js";
import { authenticateToken } from "./Middlewares/Auth.js";
import { generateAIResponse } from "./Controller/Aiagent.js";
import { FetchInternships } from "./Controller/InternshipController.js";
import * as MailController from "./Controller/Mail.js";
import { startPushScheduler } from "./Controller/PushController.js";

const PORT = Number(process.env.PORT) || 4000;
const app = express();

// Fail fast before listening when the Admin SDK credential is missing or invalid.
getFirestore();

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Too many requests, please try again later." },
});

// ---------------------------------------------------------------------------
// Middleware
// ---------------------------------------------------------------------------
const allowedOrigin = process.env.CORS_ORIGIN;
app.use(helmet());
app.use(
  cors({
    origin: allowedOrigin
      ? allowedOrigin.split(",").map((origin) => origin.trim())
      : true,
    credentials: true,
  })
);
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));
app.use("/api", apiLimiter);

// ---------------------------------------------------------------------------
// Health checks
// ---------------------------------------------------------------------------
app.get("/health", (req, res) => res.status(200).send("OK"));

app.get("/health/live", (req, res) => {
  res.status(200).json({
    status: "UP",
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

app.get("/health/ready", async (req, res) => {
  try {
    await getFirestore().listCollections();
    return res.status(200).json({ status: "UP", database: "CONNECTED" });
  } catch (error) {
    return res.status(503).json({ status: "DOWN", database: "DISCONNECTED" });
  }
});

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------
app.use("/api/user", UserRouter);
app.use("/api/sheets", SheetRouter);
app.use("/api/notes", NoteRouter);
app.use("/api/profile", ProfileRouter);
app.post("/api/aiagent", authenticateToken, generateAIResponse);
app.use("/api/aiinterview", AIInterview);
app.use("/api/resume", AnalyzeResume);

// /api/roadmap is the canonical path; /api/create/roadmap is kept for
// backwards compatibility with older clients and documentation.
app.use("/api/roadmap", CreateRoadmap);
app.use("/api/create", CreateRoadmap);

app.get("/api/jobs", FetchInternships);
app.use("/api/contribute", openSourceRoutes);
app.use("/api/leaderboard", leaderboardRoutes);
app.use("/api/activities", ActivityRouter);
app.use("/api/notifications", NotificationRouter);
app.use("/api/groups", GroupRouter);
app.use("/api/projects", ProjectRouter);
app.use("/api/events", EventRouter);

// ---------------------------------------------------------------------------
// Fallbacks
// ---------------------------------------------------------------------------
app.use((req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.path}` });
});

app.use((error, req, res, next) => {
  console.error("Unhandled request error:", error);
  if (res.headersSent) return next(error);
  return res.status(500).json({ message: "Internal server error" });
});

if (typeof MailController.startMailScheduler === "function") {
  MailController.startMailScheduler();
}
startPushScheduler();

export default app;

// Vercel imports this module as a serverless function and must not start a
// second HTTP server.
if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`Peerly API is running on port ${PORT}`);
  });
}
