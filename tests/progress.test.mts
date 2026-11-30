import assert from "node:assert/strict";
import test from "node:test";
import { parseProgress, resumeLesson, type Lesson, type LessonProgress } from "../lib/course.ts";

test("validates timestamps, positions, and manual completion separately", () => {
  const input = { lessonId: "lesson", observedAt: 12345 };
  assert.equal(parseProgress(input, 12345), null);
  assert.equal(parseProgress({ ...input, completed: "true" }, 12345), null);
  assert.equal(parseProgress({ ...input, position: -1 }, 12345), null);
  assert.equal(parseProgress({ ...input, position: 120, observedAt: 90000 }, 12345), null);
  assert.equal(parseProgress({ ...input, completed: false }, 12345)?.completed, false);
  assert.equal(parseProgress({ ...input, position: 0 }, 12345)?.position, 0);
});

test("resumes the latest unfinished watch and advances after completion", () => {
  const lesson = { videoId: "abc", title: "Lesson", duration: 50, embeddable: true, trackingAllowed: true };
  const lessons: Lesson[] = [{ ...lesson, id: "a" }, { ...lesson, id: "b" }, { ...lesson, id: "c" }];
  const rows: LessonProgress[] = [
    { lessonId: "b", position: 25, completed: false, lastPlayedAt: "2026-01-01T12:00:00Z" },
    { lessonId: "a", position: 40, completed: false, lastPlayedAt: "2026-01-01T11:00:00Z" },
  ];
  assert.equal(resumeLesson(lessons, rows), "b");
  rows[0].completed = true;
  assert.equal(resumeLesson(lessons, rows), "a");
});

test("calculates dashboard completion independently of durations and clamps estimates", async () => {
  const { courseStats, durationEstimates, formatTime, playbackSpeeds } = await import("../lib/course.ts");
  const lesson = { videoId: "abc", title: "Lesson", duration: 60, embeddable: true, trackingAllowed: true };
  const lessons = [{ ...lesson, id: "a" }, { ...lesson, id: "b" }, { ...lesson, id: "c", duration: null }];
  const rows = [
    { lessonId: "a", position: 5, completed: true, lastPlayedAt: null },
    { lessonId: "b", position: 200, completed: false, lastPlayedAt: null },
  ];
  assert.equal(courseStats(lessons, rows).completed, 1);
  assert.deepEqual(courseStats(lessons, rows).remaining.map(({ id }) => id), ["b", "c"]);
  assert.deepEqual(durationEstimates(lessons, rows), { seconds: 120, average: 60, remainingSeconds: 0, unknown: 1 });
  assert.equal(formatTime(3710), "1h 1m");
  assert.deepEqual(playbackSpeeds.map((speed) => formatTime(3600 / speed)), ["1h 0m", "48m 0s", "40m 0s", "34m 17s", "30m 0s"]);
});
