import assert from "node:assert/strict";
import test from "node:test";
import { coursePath, lessonPath, workspaceRoute } from "../lib/workspace.ts";

test("maps workspace navigation and validates course and lesson links", () => {
  const course = "03b3f9b0-e755-49b0-b472-bfc98aac334d";
  assert.deepEqual(workspaceRoute("/"), { page: "library" });
  assert.deepEqual(workspaceRoute("/add-course"), { page: "add" });
  assert.deepEqual(workspaceRoute("/how-it-works"), { page: "guide" });
  assert.deepEqual(workspaceRoute("/about"), { page: "about" });
  assert.deepEqual(workspaceRoute("/about/extra"), { page: "missing" });
  assert.deepEqual(workspaceRoute(coursePath(course)), { page: "course", courseId: course });
  assert.deepEqual(workspaceRoute(lessonPath(course, "lesson-2")), { page: "course", courseId: course, lessonId: "lesson-2" });
  assert.deepEqual(workspaceRoute(lessonPath(course, "lesson==")), { page: "course", courseId: course, lessonId: "lesson==" });
  assert.equal(workspaceRoute(lessonPath(course, "nested/path")).page, "missing");
  assert.equal(workspaceRoute("/courses/not-a-course").page, "missing");
  assert.equal(workspaceRoute(`${coursePath(course)}/lessons/a/extra`).page, "missing");
});
