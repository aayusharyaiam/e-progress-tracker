"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { User } from "firebase/auth";
import type { Course } from "../lib/course";
import { accountFetch } from "../lib/account-client";
import { coursePath, lessonPath, type WorkspaceRoute } from "../lib/workspace";
import { Study } from "./study";
import { Reveal } from "./motion";
import { BackLink } from "./navigation";

function CourseList({ courses, compact = false }: { courses: Course[]; compact?: boolean }) {
  return (
    <ul className={compact ? "recent-courses" : "course-grid"}>
      {courses.map((course) => <li key={course.id}>
        <Link href={coursePath(course.id)} className={compact ? "recent-course" : "course-card panel"}>
          {!compact && <span className="course-art" aria-hidden="true">
            {course.lessons[0]?.thumbnail ? <Image src={course.lessons[0].thumbnail} alt="" fill sizes="(max-width: 680px) 90vw, 320px" unoptimized />
              : <span className="course-icon">{course.kind === "playlist" ? "▤" : "▶"}</span>}
          </span>}
          {compact && <span className="lesson-thumbnail" aria-hidden="true">
            {course.lessons[0]?.thumbnail ? <Image src={course.lessons[0].thumbnail} alt="" fill sizes="96px" unoptimized /> : "▶"}
          </span>}
          <span className="course-text">
            <strong>{course.title}</strong>
            <small>{course.kind === "playlist" ? "Playlist" : "Video"} · {course.lessons.length} {course.lessons.length === 1 ? "lesson" : "lessons"}</small>
          </span>
        </Link>
      </li>)}
    </ul>
  );
}

export function Library({ user, estimates, route }: { user: User; estimates: boolean; route: WorkspaceRoute }) {
  const [courses, setCourses] = useState<Course[] | null>(null);
  const [message, setMessage] = useState("");
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [added, setAdded] = useState<Course | null>(null);
  const changes = useRef(new Map<string, Course>());

  useEffect(() => {
    const controller = new AbortController();
    void accountFetch<Course[]>(user, "/api/courses", { signal: controller.signal }).then((list) => {
      if (controller.signal.aborted) return;
      const saved = new Set(list.map(({ id }) => id));
      setCourses([...Array.from(changes.current.values()).filter(({ id }) => !saved.has(id)).reverse(), ...list]);
    }).catch((error: Error) => { if (!controller.signal.aborted) setLoadError(error.message); });
    return () => controller.abort();
  }, [user, attempt]);

  async function addCourse(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const url = new FormData(form).get("url");
    setBusy(true);
    setMessage("");
    setAdded(null);
    try {
      const course = await accountFetch<Course>(user, "/api/courses", { method: "POST", body: JSON.stringify({ url }) });
      changes.current.set(course.id, course);
      setCourses((list) => list ? list.some(({ id }) => id === course.id) ? list : [course, ...list] : [course]);
      setAdded(course);
      form.reset();
    } catch (error) {
      setMessage((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const loadFailure = loadError && <div className="load-failure" role="status">
    <p>{loadError}</p>
    <button type="button" className="secondary" onClick={() => {
      setLoadError("");
      setAttempt(attempt + 1);
    }}>Retry loading courses</button>
  </div>;

  if (route.page === "course") {
    const course = courses?.find(({ id }) => id === route.courseId);
    if (!course) return <div className="page-flow"><BackLink href="/courses">Back to all courses</BackLink>{loadFailure || <p className="page-status" role="status">{courses ? "This course is unavailable in your library." : "Loading course…"}</p>}</div>;
    return <Study key={course.id} user={user} course={course} lessonId={route.lessonId} estimates={estimates} onPlayed={(row) => {
      setCourses((list) => list?.map((item) => item.id === course.id && row.lastPlayedAt && (!item.lastPlayedAt || row.lastPlayedAt >= item.lastPlayedAt)
        ? { ...item, lastPlayedAt: row.lastPlayedAt, resumeLessonId: row.completed ? null : row.lessonId }
        : item) ?? null);
    }} />;
  }

  if (route.page === "missing") return <><h1 className="page-title">Page unavailable</h1><BackLink href="/courses">Back to all courses</BackLink></>;

  if (route.page === "add") return (
    <Reveal className="page-flow">
      <header className="page-heading"><h1 className="page-title">Add course</h1><p>Paste a YouTube playlist or a single video link.</p></header>
      <form onSubmit={addCourse} className="panel import-form">
        <label htmlFor="course-url">YouTube link</label>
        <div><input id="course-url" name="url" type="url" placeholder="https://www.youtube.com/…" required className="field" />
          <button disabled={busy} className="action">{busy ? "Importing…" : "Add course"}</button></div>
        {message && <p role="status" className="inline-error">{message}</p>}
        {added && <p role="status">Saved to your library. <Link href={coursePath(added.id)} className="text-link">Open course</Link></p>}
      </form>
      <section className="panel recent-panel">
        <div className="section-heading"><h2>Recently added</h2><Link href="/courses" className="text-link">All courses</Link></div>
        {loadFailure}
        {!!courses?.length && <CourseList courses={courses.slice(0, 3)} compact />}
        {!loadError && !courses?.length && <p className="muted">{courses ? "No courses added yet." : "Loading recently added courses…"}</p>}
      </section>
    </Reveal>
  );

  const recent = courses?.filter((course) => course.lastPlayedAt && course.lessons.length)
    .reduce<Course | undefined>((latest, course) => !latest || course.lastPlayedAt! > latest.lastPlayedAt! ? course : latest, undefined);

  const searchTerm = query.trim().toLowerCase();
  const visible = courses?.filter(({ title }) => title.toLowerCase().includes(searchTerm));

  return (
    <Reveal className="page-flow">
      <header className="page-heading heading-with-action">
        <div><h1 className="page-title">All courses</h1><p>Your saved playlists and one-shot lectures.</p></div>
        <Link className="action" href="/add-course">Add course</Link>
      </header>
      {recent && <section className="continue-banner">
        <div><span>Continue learning</span><h2>{recent.title}</h2></div>
        <Link href={recent.resumeLessonId ? lessonPath(recent.id, recent.resumeLessonId) : coursePath(recent.id)} className="action">Resume course</Link>
      </section>}
      {loadFailure}
      {courses === null && !loadError && <p role="status">Loading courses…</p>}
      {courses?.length === 0 && <div className="panel empty-state"><h2>Your library is empty</h2><p>Add a YouTube playlist or video to get started.</p><Link href="/add-course" className="secondary">Add your first course</Link></div>}
      {!!courses?.length && (
        <section className="library-results" aria-label="Saved courses">
          <label className="course-search">Search your courses
            <input className="field" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by course title" />
          </label>
          {visible?.length ? <CourseList courses={visible} /> : <p className="panel empty-state" role="status">No courses match your search.</p>}
        </section>
      )}
    </Reveal>
  );
}
