import test from "node:test";
import assert from "node:assert/strict";
import { createAuthMiddleware, extractToken } from "../Middlewares/AuthCore.js";

const makeRes = () => {
  const res = { statusCode: 200, body: undefined };
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.json = (body) => {
    res.body = body;
    return res;
  };
  return res;
};

test("extractToken reads Bearer and fallback headers", () => {
  assert.equal(extractToken({ authorization: "Bearer abc123" }), "abc123");
  assert.equal(extractToken({ authorization: "Token abc123" }), "abc123");
  assert.equal(extractToken({ authorization: "Bearer   " }), null);
  assert.equal(extractToken({}), null);
});

test("auth middleware rejects a missing token", async () => {
  const middleware = createAuthMiddleware(async () => ({ uid: "u1" }));
  const req = { headers: {} };
  const res = makeRes();
  let nextCalled = false;

  await middleware(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 401);
  assert.deepEqual(res.body, { message: "Please login" });
});

test("auth middleware rejects an invalid token", async () => {
  const middleware = createAuthMiddleware(async () => null);
  const req = { headers: { authorization: "Bearer bad" } };
  const res = makeRes();
  let nextCalled = false;

  await middleware(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 403);
  assert.deepEqual(res.body, { message: "Invalid or expired token" });
});
