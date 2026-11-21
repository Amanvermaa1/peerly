import test from "node:test";
import assert from "node:assert/strict";

import { isReviewAuthor } from "../Controller/ActivityController.js";

test("review ownership uses authorUid when present", () => {
  const req = { user: { uid: "uid-1", name: "Same Name", email: "a@b.c" } };
  assert.equal(isReviewAuthor({ authorUid: "uid-1" }, req), true);
  assert.equal(isReviewAuthor({ authorUid: "uid-2" }, req), false);
});

test("legacy reviews fall back to author name or email", () => {
  const req = { user: { uid: "uid-1", name: "Ada", email: "ada@example.com" } };
  assert.equal(isReviewAuthor({ author: "Ada" }, req), true);
  assert.equal(isReviewAuthor({ author: "ada@example.com" }, req), true);
  assert.equal(isReviewAuthor({ author: "Someone Else" }, req), false);
});

test("missing user never owns a review", () => {
  assert.equal(isReviewAuthor({ authorUid: "uid-1" }, {}), false);
});
