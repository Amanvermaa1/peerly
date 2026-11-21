import User from "../Model/User.js";
import { generateJson, getGeminiModel } from "../utils/gemini.js";

const isNonEmptyString = (value) =>
  typeof value === "string" && value.trim().length > 0;

const asText = (value) => {
  if (typeof value === "string") return value.trim();
  return value === undefined || value === null ? "" : String(value);
};

const asArray = (value) => {
  if (Array.isArray(value)) return value.filter((item) => item !== undefined && item !== null);
  return value === undefined || value === null ? [] : [value];
};

const clampPercentage = (value) => Math.min(100, Math.max(0, value));

const findRoadmap = (user, id) => {
  if (!user || !Array.isArray(user.roadmaps)) return null;
  if (typeof user.roadmaps.id === "function") {
    const byId = user.roadmaps.id(id);
    if (byId) return byId;
  }
  return user.roadmaps.find(
    (item) => item._id && item._id.toString() === String(id)
  );
};

const sanitizeStage = (stage) => ({
  stage: asText(stage?.stage),
  description: asText(stage?.description),
  duration: asText(stage?.duration),
  topics_to_learn: asArray(stage?.topics_to_learn),
  action_steps: asArray(stage?.action_steps),
  motivation_reminder: asText(stage?.motivation_reminder),
  resources: asArray(stage?.resources),
  difficulty_level: asText(stage?.difficulty_level),
  expected_outcome: asText(stage?.expected_outcome),
});

export const generateRoadmap = async (req, res) => {
  try {
    const { goal, skillLevel, availableTimePerWeek, learningStyle } =
      req.body || {};

    if (
      !isNonEmptyString(goal) ||
      !isNonEmptyString(skillLevel) ||
      !isNonEmptyString(availableTimePerWeek) ||
      !isNonEmptyString(learningStyle)
    ) {
      return res.status(400).json({ message: "Missing required fields." });
    }

    const prompt = `
You are a personal mentor helping a user create a personalized skill roadmap.

Here are the user's details:
- Goal: ${goal}
- Current Skill Level: ${skillLevel}
- Available Time per Week: ${availableTimePerWeek}
- Preferred Learning Style: ${learningStyle}

Create a skill roadmap based on the above details. The roadmap must:
- Be divided into clear stages (around 5-8 stages depending on goal complexity).
- Each stage should include:
    - "stage": Name of the stage (short, inspiring title).
    - "description": What this stage is about (in simple and motivating language).
    - "duration": Estimated time to complete this stage (based on user's available time).
    - "topics_to_learn": A list of important topics the user must focus on in this stage.
    - "action_steps": Step-by-step tasks the user should perform to complete this stage.
    - "motivation_reminder": A small motivational message encouraging the user to complete this stage and move closer to their goal.
    - "resources": 2-3 best online resources (YouTube videos, free courses, books).
    - "difficulty_level": Label the stage as "Easy", "Medium", or "Hard".
    - "expected_outcome": What the user can achieve after completing this stage.

Format the full output as a clean, valid JSON array.

Only return the JSON output.
    `;

    let parsed;
    try {
      const model = getGeminiModel(undefined /* default model */);
      parsed = await generateJson(model, prompt);
    } catch (error) {
      console.error("Roadmap generation failed:", error?.message);
      return res.status(502).json({ message: "AI service unavailable" });
    }

    const rawRoadmap = Array.isArray(parsed) ? parsed : parsed?.roadmap;
    if (!Array.isArray(rawRoadmap) || rawRoadmap.length === 0) {
      return res.status(502).json({ message: "AI service unavailable" });
    }

    const stages = rawRoadmap
      .filter((stage) => stage && typeof stage === "object")
      .map(sanitizeStage);
    if (stages.length === 0) {
      return res.status(502).json({ message: "AI service unavailable" });
    }

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    if (!Array.isArray(user.roadmaps)) user.roadmaps = [];
    user.roadmaps.push({
      goal: goal.trim(),
      skillLevel: skillLevel.trim(),
      availableTimePerWeek: availableTimePerWeek.trim(),
      learningStyle: learningStyle.trim(),
      roadmap: stages,
      completionPercentage: 0,
    });
    await user.save();

    const savedRoadmap = user.roadmaps[user.roadmaps.length - 1];

    return res.status(201).json({
      message: "Roadmap generated successfully",
      roadmap: stages,
      savedRoadmap,
    });
  } catch (error) {
    console.error("Error generating roadmap:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const getRoadmaps = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    return res.status(200).json({ roadmaps: user.roadmaps || [] });
  } catch (error) {
    console.error("Error fetching roadmaps:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const getRoadmapById = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    const roadmap = findRoadmap(user, req.params.id);
    if (!roadmap) return res.status(404).json({ message: "Roadmap not found" });

    return res.status(200).json({ roadmap });
  } catch (error) {
    console.error("Error fetching roadmap:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const updateRoadmapProgress = async (req, res) => {
  try {
    const { completionPercentage, completedStages } = req.body || {};

    if (
      (completionPercentage === undefined || completionPercentage === null) &&
      (completedStages === undefined || completedStages === null)
    ) {
      return res.status(400).json({
        message: "completionPercentage or completedStages is required",
      });
    }

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    const roadmap = findRoadmap(user, req.params.id);
    if (!roadmap) return res.status(404).json({ message: "Roadmap not found" });

    let percentage;
    if (completionPercentage !== undefined && completionPercentage !== null) {
      const value = Number(completionPercentage);
      if (!Number.isFinite(value)) {
        return res.status(400).json({ message: "Invalid completionPercentage" });
      }
      percentage = value;
    } else {
      const completed = Array.isArray(completedStages)
        ? completedStages.length
        : Number(completedStages);
      if (!Number.isFinite(completed) || completed < 0) {
        return res.status(400).json({ message: "Invalid completedStages" });
      }
      const totalStages = Array.isArray(roadmap.roadmap)
        ? roadmap.roadmap.length
        : 0;
      percentage = (completed / Math.max(totalStages, 1)) * 100;
    }

    roadmap.completionPercentage = clampPercentage(percentage);
    await user.save();

    return res.status(200).json({ roadmap });
  } catch (error) {
    console.error("Error updating roadmap progress:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const deleteRoadmap = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    const roadmap = findRoadmap(user, req.params.id);
    if (!roadmap) return res.status(404).json({ message: "Roadmap not found" });

    user.roadmaps.pull(roadmap._id);
    await user.save();

    return res.status(200).json({ message: "Roadmap deleted successfully" });
  } catch (error) {
    console.error("Error deleting roadmap:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};
