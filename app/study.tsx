"use client";

import { useEffect, useRef, useState } from "react";
import type { User } from "firebase/auth";
import { resumeLesson, type Course, type LessonProgress, type ProgressUpdate } from "../lib/course.ts";
import { accountFetch } from "../lib/account-client";
import { YouTubePlayer } from "./youtube-player";
import { CourseDashboard } from "./course-dashboard";

export function Study({ user, course, estimates, onPlayed }: { user: User; course: Course; lessonId?: string; estimates: boolean; onPlayed(time: string): void }) {
  const [progress, setProgress] = useState<LessonProgress[] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const playerHeading = useRef<HTMLHeadingElement>(null);
  const token = useRef("");
  const timestamp = useRef(0);
  const applied = useRef(new Map<string, number>());
  const path = `/api/courses/${course.id}/progress`;

  useEffect(() => {
    const controller = new AbortController();
    void user.getIdToken().then((value) => { token.current = value; }).catch(() => {});
    void accountFetch<LessonProgress[]>(user, path, { signal: controller.signal }).then((rows) => {
      if (!controller.signal.aborted) {
        setProgress(rows);
        setSelected(resumeLesson(course.lessons, rows));
      }
    }).catch((error: Error) => { if (!controller.signal.aborted) setMessage(error.message); });
    return () => controller.abort();
  }, [user, path, course.lessons]);

  function save(values: Omit<ProgressUpdate, "observedAt">, immediate = false) {
    timestamp.current = Math.max(Date.now(), timestamp.current + 1);
    const observedAt = timestamp.current;
    const body = JSON.stringify({ ...values, observedAt });
    if (immediate && token.current) {
      void fetch(path, { method: "POST", headers: { Authorization: `Bearer ${token.current}`, "Content-Type": "application/json" }, body, keepalive: true }).catch(() => {});
      return;
    }
    void (async () => {
      try {
        token.current = await user.getIdToken();
        const row = await accountFetch<LessonProgress>(user, path, { method: "POST", body, keepalive: true });
        if ((applied.current.get(row.lessonId) ?? 0) > observedAt) return;
        applied.current.set(row.lessonId, observedAt);
        if (row.lastPlayedAt) onPlayed(row.lastPlayedAt);
        setProgress((rows) => [...(rows ?? []).filter((item) => item.lessonId !== row.lessonId), row]);
        setMessage("");
      } catch {
        setMessage("Progress couldn’t sync. Play or pause again to retry.");
      }
    })();
  }

  const lesson = course.lessons.find(({ id }) => id === selected);
  const current = progress?.find(({ lessonId }) => lessonId === selected);
  return (
    <div className="space-y-4">
      <h2 ref={playerHeading} tabIndex={-1} className="text-2xl font-semibold">{course.title}</h2>
      {message && <p role="status">{message}</p>}
      {!progress && !message && <p>Loading progress…</p>}
      {progress && <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_17rem]">
        {lesson ? <div>
          <h3 className="mb-2 font-semibold">{lesson.title}</h3>
          <YouTubePlayer key={lesson.id} lesson={lesson} position={current?.completed ? 0 : current?.position ?? 0}
            save={(position, completed, immediate) => save({ lessonId: lesson.id, position, ...(completed ? { completed } : {}) }, immediate)} />
          {!lesson.trackingAllowed && <p className="mt-2 text-sm text-slate-600">Automatic bookmarks are unavailable for this lesson.</p>}
          <button type="button" onClick={() => save({ lessonId: lesson.id, completed: !current?.completed })} className="mt-3 block rounded-xl bg-indigo-100 px-4 py-2 font-semibold text-indigo-900">
            {current?.completed ? "Mark incomplete" : "Mark complete"}
          </button>
        </div> : <p>This playlist has no lessons.</p>}
        <ol className="space-y-2" aria-label="Playlist lessons">{course.lessons.map((item) => (
          <li key={item.id}><button type="button" aria-current={selected === item.id ? "true" : undefined} onClick={() => setSelected(item.id)}
            className="w-full rounded-xl border border-slate-200 bg-white p-3 text-left aria-[current=true]:border-indigo-700">
            {item.title}
            {progress.some((row) => row.lessonId === item.id && row.completed) && <span className="block text-sm text-indigo-700">Completed</span>}
          </button></li>
        ))}</ol>
      </div>}
      {progress && <CourseDashboard lessons={course.lessons} progress={progress} estimates={estimates} selected={selected} select={(id) => {
        setSelected(id);
        playerHeading.current?.focus({ preventScroll: true });
        playerHeading.current?.scrollIntoView({ block: "start" });
      }} />}
    </div>
  );
}
