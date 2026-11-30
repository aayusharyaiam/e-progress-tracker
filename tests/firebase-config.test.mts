import assert from "node:assert/strict";
import test from "node:test";
import { firebaseWebFields, isFirebaseWebConfig } from "../lib/firebase-config.ts";

test("requires all four Firebase web fields, including a nonblank project ID", () => {
  assert.deepEqual(Object.values(firebaseWebFields), [
    "NEXT_PUBLIC_FIREBASE_API_KEY",
    "NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN",
    "NEXT_PUBLIC_FIREBASE_PROJECT_ID",
    "NEXT_PUBLIC_FIREBASE_APP_ID",
  ]);
  const config = { apiKey: "fixture", authDomain: "example.firebaseapp.com", projectId: "example", appId: "fixture-app" };
  assert.equal(isFirebaseWebConfig(config), true);
  assert.equal(isFirebaseWebConfig({ ...config, projectId: "  " }), false);
  assert.equal(isFirebaseWebConfig({ ...config, appId: undefined }), false);
  assert.equal(isFirebaseWebConfig(null), false);
});
