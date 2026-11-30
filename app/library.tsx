"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { User } from "firebase/auth";
import type { Course } from "../lib/course.ts";
import { Study } from "./study";
import { accountFetch } from "../lib/account-client";
import { Reveal } from "./motion";

export function Library({ user, estimates }: { user: User; estimates: boolean }) {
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
      setCourses((list) => [
        { ...course, lastPlayedAt: list?.find((item) => item.id === course.id)?.lastPlayedAt },
        ...(list ?? []).filter((item) => item.id !== course.id),
      ]);
      setActive(course);
      form.reset();
    } catch (error) {
      setMessage((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const recent = courses?.reduce<Course | null>((latest, course) => {
    if (!course.lastPlayedAt || !course.lessons.length) return latest;
    return !latest?.lastPlayedAt || course.lastPlayedAt > latest.lastPlayedAt ? course : latest;
  }, null);

  return (
    <section className="space-y-8" aria-label="Course library">
      <Reveal className="library-hero">
        <div>
          <h1>My library</h1>
          <p>Keep every course moving forward.</p>
        </div>
        {recent && <button className="resume-action" type="button" onClick={() => setActive(recent)}>
          <span>Continue learning</span>
          <strong>{recent.title}</strong>
        </button>}
      </Reveal>
      <form onSubmit={addCourse} className="panel import-form">
        <label htmlFor="course-url" className="font-semibold">Add a YouTube course</label>
        <div className="flex flex-wrap gap-2">
          <input id="course-url" name="url" type="url" placeholder="Paste a playlist or video link" required className="field min-w-0 flex-1" />
          <button disabled={busy} className="action">{busy ? "Importing…" : "Add course"}</button>
        </div>
      </form>
      {message && <p role="status">{message}</p>}
      <div>
        <h2 className="text-2xl font-semibold">Saved courses</h2>
        {courses === null && !message && <p className="mt-3">Loading courses…</p>}
        {courses?.length === 0 && <p className="mt-3 text-slate-600">Add a playlist or lecture to start studying.</p>}
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {courses?.map((course) => (
            <li key={course.id}>
              <button type="button" onClick={() => setActive(course)} aria-pressed={active?.id === course.id} className="course-card panel">
                <span className="course-icon" aria-hidden="true">{course.kind === "playlist" ? "≡" : "▶"}</span>
                <span className="block break-words font-semibold">{course.title}</span>
                <span className="text-sm text-slate-600">{course.lessons.length} {course.lessons.length === 1 ? "lesson" : "lessons"}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      {active && <Reveal key={active.id} className="study-section"><Study user={user} course={active} estimates={estimates} onPlayed={(time) => {
        setCourses((list) => list?.map((item) => item.id === active.id && (!item.lastPlayedAt || time > item.lastPlayedAt)
          ? { ...item, lastPlayedAt: time }
          : item) ?? null);
      }} /></Reveal>}
    </section>
  );
}
