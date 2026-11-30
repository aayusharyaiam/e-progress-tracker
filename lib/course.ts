export type Source = { kind: "video" | "playlist"; id: string };

export type Lesson = {
  id: string;
  videoId: string;
  title: string;
  duration: number | null;
  embeddable: boolean;
  trackingAllowed: boolean;
  channelId?: string;
  channelTitle?: string;
  thumbnail?: string;
  likes?: string;
  views?: string;
};

export type Course = {
  id: string;
  sourceId: string;
  kind: Source["kind"];
  title: string;
  lessons: Lesson[];
  lastPlayedAt?: string | null;
  resumeLessonId?: string | null;
};

export function parseSource(input: string): Source | null {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) return null;
  const short = url.hostname === "youtu.be";
  if (!short && !["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com"].includes(url.hostname)) return null;
  const [, first, second] = url.pathname.split("/");
  const playlist = url.searchParams.get("list");
  if (!short && !["playlist", "watch", "shorts", "live", "embed"].includes(first)) return null;
  if (playlist && /^[\w-]{2,128}$/.test(playlist) && !/^(RD|UL)/.test(playlist) && playlist !== "WL") {
    return { kind: "playlist", id: playlist };
  }
  const id = short ? first : first === "watch" ? url.searchParams.get("v") : second;
  return id && /^[\w-]{11}$/.test(id) ? { kind: "video", id } : null;
}

export function durationSeconds(value?: string): number | null {
  const parts = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(value ?? "");
  if (!parts) return null;
  const [, days = "0", hours = "0", minutes = "0", seconds = "0"] = parts;
  const total = Number(days) * 86400 + Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds);
  return Number.isSafeInteger(total) && total > 0 ? total : null;
}

export type LessonProgress = {
  lessonId: string;
  position: number;
  completed: boolean;
  lastPlayedAt: string | null;
};

export type ProgressUpdate = {
  lessonId: string;
  position?: number;
  completed?: boolean;
  observedAt: number;
};

export function parseProgress(value: unknown, now = Date.now()): ProgressUpdate | null {
  if (!value || typeof value !== "object") return null;
  const { lessonId, position, completed, observedAt } = value as Record<string, unknown>;
  if (typeof lessonId !== "string" || lessonId.length < 1 || lessonId.length > 256) return null;
  if (position !== undefined && (typeof position !== "number" || !Number.isSafeInteger(position) || position < 0 || position > 2_147_483_647)) return null;
  if (completed !== undefined && typeof completed !== "boolean") return null;
  if (completed === undefined && position === undefined) return null;
  if (typeof observedAt !== "number" || !Number.isSafeInteger(observedAt) || observedAt < 0 || observedAt > now + 60_000) return null;
  return { lessonId, position, completed, observedAt };
}

export function resumeLesson(lessons: Lesson[], progress: LessonProgress[]): string | null {
  const last = progress.filter((item) => item.lastPlayedAt && lessons.some((lesson) => lesson.id === item.lessonId))
    .sort((a, b) => Date.parse(b.lastPlayedAt!) - Date.parse(a.lastPlayedAt!))[0];
  if (last && !last.completed) return last.lessonId;
  const completed = new Set(progress.filter((item) => item.completed).map((item) => item.lessonId));
  return lessons.find((lesson) => !completed.has(lesson.id) && lesson.embeddable)?.id ?? last?.lessonId ?? lessons[0]?.id ?? null;
}

export function courseStats(lessons: Lesson[], progress: LessonProgress[]) {
  const byLesson = new Map(progress.map((entry) => [entry.lessonId, entry]));
  const remaining = lessons.filter((lesson) => !byLesson.get(lesson.id)?.completed);
  return { completed: lessons.length - remaining.length, remaining, byLesson };
}

export const playbackSpeeds = [1, 1.25, 1.5, 1.75, 2] as const;

export function durationEstimates(lessons: Lesson[], progress: LessonProgress[]) {
  const { byLesson, remaining } = courseStats(lessons, progress);
  const timed = lessons.filter((lesson) => lesson.duration !== null);
  const seconds = timed.reduce((sum, lesson) => sum + lesson.duration!, 0);
  const remainingSeconds = remaining.reduce((sum, lesson) => {
    if (lesson.duration === null) return sum;
    const position = byLesson.get(lesson.id)?.position ?? 0;
    return sum + Math.max(0, lesson.duration - position);
  }, 0);
  return { seconds, average: timed.length ? seconds / timed.length : 0, remainingSeconds, unknown: lessons.length - timed.length };
}

export function formatTime(seconds: number) {
  const rounded = Math.max(0, Math.round(seconds));
  const hours = Math.floor(rounded / 3600);
  const minutes = Math.floor((rounded % 3600) / 60);
  if (hours) return `${hours}h ${minutes}m`;
  return minutes ? `${minutes}m ${rounded % 60}s` : `${rounded}s`;
}
