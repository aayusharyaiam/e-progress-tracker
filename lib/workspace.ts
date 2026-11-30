const courseId = /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i;

export type WorkspaceRoute =
  | { page: "library" | "add" | "guide" | "about" | "missing" }
  | { page: "course"; courseId: string; lessonId?: string };

export function workspaceRoute(path: string): WorkspaceRoute {
  const segments = path.split("/").filter(Boolean);
  if (!segments.length || (segments.length === 1 && segments[0] === "courses")) return { page: "library" };
  if (segments.length === 1 && segments[0] === "add-course") return { page: "add" };
  if (segments.length === 1 && segments[0] === "how-it-works") return { page: "guide" };
  if (segments.length === 1 && segments[0] === "about") return { page: "about" };
  if (segments[0] === "courses" && courseId.test(segments[1] ?? "")) {
    if (segments.length === 2) return { page: "course", courseId: segments[1] };
    if (segments.length === 4 && segments[2] === "lessons") {
      try {
        const lessonId = decodeURIComponent(segments[3]);
        if (/^[\w=-]{1,256}$/.test(lessonId)) return { page: "course", courseId: segments[1], lessonId };
      } catch {
        return { page: "missing" };
      }
    }
  }
  return { page: "missing" };
}

export const coursePath = (id: string) => `/courses/${id}`;
export const lessonPath = (course: string, lesson: string) => `${coursePath(course)}/lessons/${encodeURIComponent(lesson)}`;
