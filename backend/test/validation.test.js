import test from "node:test";
import assert from "node:assert/strict";
import {
  getInterviewId,
  isOwnedInterview,
  progressUpdateError,
  roadmapRequestError,
} from "../utils/Validation.js";

test("roadmapRequestError requires every field", () => {
  const valid = {
    goal: "Backend",
    skillLevel: "Intermediate",
    availableTimePerWeek: "5 hours",
    learningStyle: "Project-based",
  };

  assert.equal(roadmapRequestError(valid), null);
  assert.equal(
    roadmapRequestError({ ...valid, learningStyle: undefined }),
    "Missing required fields."
  );
  assert.equal(
    roadmapRequestError({ ...valid, goal: "   " }),
    "Missing required fields."
  );
});

test("progressUpdateError rejects bad completionPercentage", () => {
  assert.equal(
    progressUpdateError({}),
    "completionPercentage or completedStages is required"
  );
  assert.equal(
    progressUpdateError({ completionPercentage: "not-a-number" }),
    "Invalid completionPercentage"
  );
  assert.equal(progressUpdateError({ completionPercentage: 42 }), null);
});

test("interview reset validates id and ownership", () => {
  assert.equal(getInterviewId({ params: { interviewId: "i1" }, body: {} }), "i1");
  assert.equal(getInterviewId({ params: {}, body: { interviewId: "i2" } }), "i2");
  assert.equal(getInterviewId({ params: {}, body: {} }), null);

  assert.equal(isOwnedInterview({ ownerUid: "u1" }, "u1"), true);
  assert.equal(isOwnedInterview({ ownerUid: "u1" }, "u2"), false);
  assert.equal(isOwnedInterview(null, "u1"), false);
  assert.equal(isOwnedInterview({ ownerUid: "u1" }, null), false);
});
