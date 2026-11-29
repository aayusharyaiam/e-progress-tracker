"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { User } from "firebase/auth";
import type { Course } from "../lib/course.mts";

export async function accountFetch<T>(user: User, path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: { Authorization: `Bearer ${await user.getIdToken()}`, "Content-Type": "application/json" },
  });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error ?? "The request failed.");
  return payload as T;
}

export function Library({ user }: { user: User }) {
  const [courses, setCourses] = useState<Course[] | null>(null);
  const [active, setActive] = useState<Course | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    void accountFetch<Course[]>(user, "/api/courses", { signal: controller.signal }).then(setCourses, (error: Error) => {
      if (!controller.signal.aborted) setMessage(error.message);
    });
    return () => controller.abort();
  }, [user]);

  async function addCourse(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const url = new FormData(form).get("url");
    setBusy(true);
    setMessage("");
    try {
      const course = await accountFetch<Course>(user, "/api/courses", { method: "POST", body: JSON.stringify({ url }) });
      setCourses((list) => [course, ...(list ?? []).filter((item) => item.id !== course.id)]);
      setActive(course);
      form.reset();
    } catch (error) {
      setMessage((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mt-8 space-y-8" aria-label="Course library">
      <form onSubmit={addCourse} className="space-y-2">
        <label htmlFor="course-url" className="font-semibold">Add a YouTube course</label>
        <div className="flex flex-wrap gap-2">
          <input id="course-url" name="url" type="url" placeholder="Paste a playlist or video link" required className="min-w-56 flex-1 rounded-xl border border-slate-300 bg-white px-4 py-3" />
          <button disabled={busy} className="rounded-xl bg-indigo-700 px-4 py-3 font-semibold text-white disabled:opacity-50">{busy ? "Importing…" : "Add course"}</button>
        </div>
      </form>
      {message && <p role="status">{message}</p>}
      <div>
        <h2 className="text-2xl font-semibold">My library</h2>
        {courses === null && !message && <p className="mt-3">Loading courses…</p>}
        {courses?.length === 0 && <p className="mt-3 text-slate-600">Add a playlist or lecture to start studying.</p>}
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {courses?.map((course) => (
            <li key={course.id}>
              <button type="button" onClick={() => setActive(course)} aria-pressed={active?.id === course.id} className="w-full rounded-xl border border-slate-200 bg-white p-4 text-left hover:border-indigo-600">
                <span className="block font-semibold">{course.title}</span>
                <span className="text-sm text-slate-600">{course.lessons.length} {course.lessons.length === 1 ? "lesson" : "lessons"}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      {active && <div>
        <h2 className="text-2xl font-semibold">{active.title}</h2>
        <ol className="mt-4 list-decimal space-y-2 pl-6">{active.lessons.map((lesson) => <li key={lesson.id}>{lesson.title}</li>)}</ol>
      </div>}
    </section>
  );
}
