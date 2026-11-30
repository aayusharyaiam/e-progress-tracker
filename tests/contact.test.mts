import assert from "node:assert/strict";
import test from "node:test";
import { submitContact } from "../lib/contact.ts";
import { developer } from "../lib/developer.ts";

const valid = { name: " Learner ", email: "learner@example.com", message: " Thanks for the app. " };
const request = (body: unknown, headers: HeadersInit = {}) => new Request("https://tracker.example/api/contact", {
  method: "POST",
  headers: { "Content-Type": "application/json", ...headers },
  body: JSON.stringify(body),
});

test("forwards a validated contact message to the portfolio inbox", async (t) => {
  const send = t.mock.method(globalThis, "fetch", async (url: string, options: RequestInit) => {
    assert.equal(url, `https://formsubmit.co/ajax/${developer.email}`);
    assert.deepEqual(JSON.parse(String(options.body)), {
      name: "Learner",
      email: "learner@example.com",
      message: "Thanks for the app.",
      _subject: "New message from E-Progress Tracker",
      _captcha: "false",
      _url: "https://tracker.example/about",
    });
    return Response.json({ success: "true" });
  });

  const response = await submitContact(request({ ...valid, _cc: "other@example.com" }));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { success: true });
  assert.equal(send.mock.callCount(), 1);
});

test("rejects invalid, cross-site, and oversized requests and ignores the honeypot", async (t) => {
  const send = t.mock.method(globalThis, "fetch", async () => Response.json({ success: true }));
  assert.equal((await submitContact(request({ ...valid, email: "not-an-email" }))).status, 400);
  assert.equal((await submitContact(request(valid, { "sec-fetch-site": "cross-site" }))).status, 403);
  assert.equal((await submitContact(request({ ...valid, message: "a".repeat(20_000) }))).status, 413);
  assert.equal((await submitContact(request({ ...valid, website: "autofill" }))).status, 200);
  assert.equal(send.mock.callCount(), 0);
});

test("reports provider failure and limits repeat mail requests", async (t) => {
  const send = t.mock.method(globalThis, "fetch", async () => Response.json({ success: "false" }));
  const body = { ...valid, email: "repeat@example.com" };
  for (let attempt = 0; attempt < 3; attempt++) {
    assert.equal((await submitContact(request(body))).status, 502);
  }
  assert.equal((await submitContact(request(body))).status, 429);
  assert.equal(send.mock.callCount(), 3);
});
