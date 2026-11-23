import test from "node:test";
import assert from "node:assert/strict";

import { assertCredentialSource } from "../Config/Firebase.js";

test("credential guard requires a usable Admin SDK source", () => {
  const inline = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  const path = process.env.GOOGLE_APPLICATION_CREDENTIALS;

  try {
    delete process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    delete process.env.GOOGLE_APPLICATION_CREDENTIALS;
    assert.throws(() => assertCredentialSource(), /credential missing/);

    process.env.GOOGLE_APPLICATION_CREDENTIALS = "C:/definitely/missing-service-account.json";
    assert.throws(() => assertCredentialSource(), /points to a missing file/);

    process.env.FIREBASE_SERVICE_ACCOUNT_JSON = "{}";
    assert.doesNotThrow(() => assertCredentialSource());
  } finally {
    if (inline === undefined) delete process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    else process.env.FIREBASE_SERVICE_ACCOUNT_JSON = inline;

    if (path === undefined) delete process.env.GOOGLE_APPLICATION_CREDENTIALS;
    else process.env.GOOGLE_APPLICATION_CREDENTIALS = path;
  }
});
