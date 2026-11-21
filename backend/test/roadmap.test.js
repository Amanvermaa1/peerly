import test from "node:test";
import assert from "node:assert/strict";
import {
  addRoadmap,
  buildRoadmap,
  findRoadmap,
  removeRoadmap,
  withCompletionPercentage,
} from "../utils/Roadmap.js";

const input = {
  goal: "  Backend  ",
  skillLevel: "Intermediate",
  availableTimePerWeek: "5 hours",
  learningStyle: "Project-based",
};

test("buildRoadmap normalizes generated stages", () => {
  const built = buildRoadmap(input, [
    {
      stage: "  Basics ",
      topics_to_learn: ["HTML", null, "CSS"],
      resources: "MDN",
      difficulty_level: "Easy",
    },
  ]);

  assert.equal(typeof built._id, "string");
  assert.equal(built.goal, "Backend");
  assert.equal(built.completionPercentage, 0);
  assert.equal(built.roadmap[0].stage, "Basics");
  assert.deepEqual(built.roadmap[0].topics_to_learn, ["HTML", "CSS"]);
  assert.deepEqual(built.roadmap[0].resources, ["MDN"]);
  assert.equal(built.roadmap[0].action_steps.length, 0);
});

test("findRoadmap matches string and numeric ids", () => {
  const user = { roadmaps: [{ _id: "r1" }, { _id: 7 }] };

  assert.equal(findRoadmap(user, "r1")._id, "r1");
  assert.equal(findRoadmap(user, "7")._id, 7);
  assert.equal(findRoadmap(user, "missing"), null);
  assert.equal(findRoadmap(null, "r1"), null);
});

test("roadmap list helpers add, clamp and remove one record", () => {
  const first = { _id: "a", completionPercentage: 0 };
  const second = { _id: "b", completionPercentage: 0 };
  const list = addRoadmap([first], second);

  assert.deepEqual(list.map((item) => item._id), ["a", "b"]);

  const updated = withCompletionPercentage(list, "b", 140);
  assert.equal(updated[0].completionPercentage, 0);
  assert.equal(updated[1].completionPercentage, 100);
  assert.notEqual(updated[1], second);

  const clamped = withCompletionPercentage(list, "b", -5);
  assert.equal(clamped[1].completionPercentage, 0);

  assert.deepEqual(removeRoadmap(updated, "b").map((item) => item._id), ["a"]);
});
