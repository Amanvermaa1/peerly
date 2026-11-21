import { getDocument, setDocument } from "../Services/Firestore.js";
import { generateJson, getGeminiModel } from "../utils/gemini.js";
import {
  addRoadmap,
  buildRoadmap,
  findRoadmap,
  removeRoadmap,
  withCompletionPercentage,
} from "../utils/Roadmap.js";
import {
  progressUpdateError,
  roadmapRequestError,
} from "../utils/Validation.js";

export const generateRoadmap = async (req, res) => {
  try {
    const { goal, skillLevel, availableTimePerWeek, learningStyle } =
      req.body || {};

    const requestError = roadmapRequestError(req.body || {});
    if (requestError) {
      return res.status(400).json({ message: requestError });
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

    const stages = rawRoadmap.filter(
      (stage) => stage && typeof stage === "object"
    );
    if (stages.length === 0) {
      return res.status(502).json({ message: "AI service unavailable" });
    }

    const uid = req.user.uid;
    const user = await getDocument(`users/${uid}`);
    if (!user) return res.status(404).json({ message: "User not found" });

    const savedRoadmap = buildRoadmap(req.body || {}, stages);
    const roadmaps = addRoadmap(
      Array.isArray(user.roadmaps) ? user.roadmaps : [],
      savedRoadmap
    );
    await setDocument("users", uid, { roadmaps });

    return res.status(201).json({
      message: "Roadmap generated successfully",
      roadmap: savedRoadmap.roadmap,
      savedRoadmap,
    });
  } catch (error) {
    console.error("Error generating roadmap:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const getRoadmaps = async (req, res) => {
  try {
    const user = await getDocument(`users/${req.user.uid}`);
    if (!user) return res.status(404).json({ message: "User not found" });

    return res.status(200).json({ roadmaps: user.roadmaps || [] });
  } catch (error) {
    console.error("Error fetching roadmaps:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const getRoadmapById = async (req, res) => {
  try {
    const user = await getDocument(`users/${req.user.uid}`);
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

    const progressError = progressUpdateError(req.body || {});
    if (progressError) {
      return res.status(400).json({ message: progressError });
    }

    const user = await getDocument(`users/${req.user.uid}`);
    if (!user) return res.status(404).json({ message: "User not found" });

    const roadmap = findRoadmap(user, req.params.id);
    if (!roadmap) return res.status(404).json({ message: "Roadmap not found" });

    let percentage;
    if (completionPercentage !== undefined && completionPercentage !== null) {
      percentage = Number(completionPercentage);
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

    const roadmaps = withCompletionPercentage(
      user.roadmaps || [],
      req.params.id,
      percentage
    );
    await setDocument("users", req.user.uid, { roadmaps });

    return res.status(200).json({
      roadmap: findRoadmap({ roadmaps }, req.params.id),
    });
  } catch (error) {
    console.error("Error updating roadmap progress:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const deleteRoadmap = async (req, res) => {
  try {
    const user = await getDocument(`users/${req.user.uid}`);
    if (!user) return res.status(404).json({ message: "User not found" });

    const roadmap = findRoadmap(user, req.params.id);
    if (!roadmap) return res.status(404).json({ message: "Roadmap not found" });

    const roadmaps = removeRoadmap(user.roadmaps || [], req.params.id);
    await setDocument("users", req.user.uid, { roadmaps });

    return res.status(200).json({ message: "Roadmap deleted successfully" });
  } catch (error) {
    console.error("Error deleting roadmap:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};
