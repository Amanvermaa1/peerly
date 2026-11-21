import { randomUUID } from "node:crypto";

const asText = (value) => {
  if (typeof value === "string") return value.trim();
  return value === undefined || value === null ? "" : String(value);
};

const asArray = (value) => {
  if (Array.isArray(value)) {
    return value.filter((item) => item !== undefined && item !== null);
  }
  return value === undefined || value === null ? [] : [value];
};

const clampPercentage = (value) => Math.min(100, Math.max(0, value));

export const findRoadmap = (user, id) =>
  (user?.roadmaps || []).find(
    (item) => item._id && String(item._id) === String(id)
  ) || null;

export const sanitizeStage = (stage) => ({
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

export const buildRoadmap = (input, rawStages) => ({
  _id: randomUUID(),
  goal: asText(input.goal),
  skillLevel: asText(input.skillLevel),
  availableTimePerWeek: asText(input.availableTimePerWeek),
  learningStyle: asText(input.learningStyle),
  roadmap: rawStages.map(sanitizeStage),
  completionPercentage: 0,
});

export const addRoadmap = (roadmaps, roadmap) => [...roadmaps, roadmap];

export const withCompletionPercentage = (roadmaps, id, percentage) =>
  roadmaps.map((item) =>
    String(item._id) === String(id)
      ? { ...item, completionPercentage: clampPercentage(percentage) }
      : item
  );

export const removeRoadmap = (roadmaps, id) =>
  roadmaps.filter((item) => String(item._id) !== String(id));
