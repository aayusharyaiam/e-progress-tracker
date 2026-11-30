import assert from "node:assert/strict";
import test from "node:test";
import { pageScrollPercent } from "../lib/scroll-progress.ts";

test("tracks document progress and clamps browser overscroll", () => {
  assert.equal(pageScrollPercent(0, 1800, 800), 0);
  assert.equal(pageScrollPercent(500, 1800, 800), 50);
  assert.equal(pageScrollPercent(1000, 1800, 800), 100);
  assert.equal(pageScrollPercent(-12, 1800, 800), 0);
  assert.equal(pageScrollPercent(1033, 1800, 800), 100);
  assert.equal(pageScrollPercent(500, 2800, 800), 25);
});

test("hides the indicator on pages with no scrollable area", () => {
  assert.equal(pageScrollPercent(0, 700, 800), null);
  assert.equal(pageScrollPercent(0, 800, 800), null);
  assert.equal(pageScrollPercent(0, 801, 800), null);
});
