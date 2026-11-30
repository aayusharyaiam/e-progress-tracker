"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { User } from "firebase/auth";
import { resumeLesson, type Course, type LessonProgress, type ProgressUpdate } from "../lib/course.ts";
import { accountFetch } from "../lib/account-client";
import { YouTubePlayer } from "./youtube-player";
import { CourseDashboard } from "./course-dashboard";
import { BackLink } from "./navigation";
import { LessonDetails } from "./lesson-details";
import { coursePath, lessonPath } from "../lib/workspace";
import { formatTime } from "../lib/course";

export function Study({ user, course, lessonId, estimates, onPlayed }: { user: User; course: Course; lessonId?: string; estimates: boolean; onPlayed(progress: LessonProgress): void }) {
  const [progress, setProgress] = useState<LessonProgress[] | null>(null);
  const [message, setMessage] = useState("");
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const playerHeading = useRef<HTMLHeadingElement>(null);
  const pageHeader = useRef<HTMLDivElement>(null);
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
      }
    }).catch((error: Error) => { if (!controller.signal.aborted) setLoadError(error.message); });
    return () => controller.abort();
  }, [user, path, attempt]);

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
        onPlayed(row);
        setProgress((rows) => [...(rows ?? []).filter((item) => item.lessonId !== row.lessonId), row]);
        setMessage("");
      } catch {
        setMessage("Progress couldn’t sync. Play or pause again to retry.");
      }
    })();
  }

  const index = course.lessons.findIndex(({ id }) => id === lessonId);
  const lesson = course.lessons[index];
  const current = progress?.find((row) => row.lessonId === lessonId);
  const resume = progress && resumeLesson(course.lessons, progress);
  const rows = new Map(progress?.map((row) => [row.lessonId, row]));

  const loaded = progress !== null;
  useEffect(() => {
    if (lessonId && playerHeading.current) {
      playerHeading.current.focus({ preventScroll: true });
      pageHeader.current?.scrollIntoView({ block: "start" });
    }
  }, [lessonId, loaded]);

  const back = lessonId ? <BackLink href={coursePath(course.id)}>Back to course</BackLink>
    : <BackLink href="/courses">Back to all courses</BackLink>;

  if (!progress) return <div className="page-flow">
    {back}
    <p className={loadError ? "inline-error" : "page-status"} role="status">{loadError || "Loading course progress…"}</p>
    {loadError && <button type="button" className="secondary" onClick={() => {
      setLoadError("");
      setAttempt(attempt + 1);
    }}>Retry loading progress</button>}
  </div>;

  const list = <ol className="lesson-list" aria-label="Course lessons">
    {course.lessons.map((item) => {
      const saved = rows.get(item.id);
      const status = saved?.completed ? "Completed" : (saved?.position ?? 0) > 0 ? "In progress" : null;
      const caption = [item.duration !== null && formatTime(item.duration), status].filter(Boolean).join(" · ");
      return (
        <li key={item.id}>
          <Link href={lessonPath(course.id, item.id)} aria-current={item.id === lessonId ? "page" : undefined} className="lesson-list-item">
            <span className="lesson-thumbnail" aria-hidden="true">
              {item.thumbnail ? <Image src={item.thumbnail} alt="" fill sizes="(max-width: 428px) 74px, 96px" unoptimized /> : "▶"}
            </span>
            <span className="course-text">
              <strong>{item.title}</strong>
              {caption && <small>{caption}</small>}
            </span>
          </Link>
        </li>
      );
    })}
  </ol>;

  if (!lessonId) return (
    <div className="page-flow">
      {back}
      <header className="page-heading heading-with-action course-heading">
        <div>
          <h1 className="page-title">{course.title}</h1>
          <p>{course.lessons.length} {course.lessons.length === 1 ? "lesson" : "lessons"}</p>
        </div>
        {resume && <Link href={lessonPath(course.id, resume)} className="action">
          {progress.some((row) => row.lastPlayedAt) ? "Resume lesson" : "Start course"}
        </Link>}
      </header>
      {message && <p role="status" className="inline-error">{message}</p>}
      <div className="course-overview">
        <CourseDashboard lessons={course.lessons} progress={progress} estimates={estimates} />
        {!!course.lessons.length && <section className="panel lesson-panel"><h2>All lessons</h2>{list}</section>}
      </div>
    </div>
  );

  if (!lesson) return <div className="page-flow">{back}<h1 className="page-title">Lesson unavailable</h1></div>;

  return (
    <div className="page-flow">
      <div className="study-header" ref={pageHeader} id="lesson-heading">
        {back}
        <header className="page-heading course-heading">
          <h1 ref={playerHeading} tabIndex={-1} className="lesson-title">{lesson.title}</h1>
          <p>{course.title}</p>
        </header>
      </div>
      {message && <p role="status" className="inline-error">{message}</p>}
      <div className="lesson-layout">
        <div className="lesson-main">
          <YouTubePlayer key={lesson.id} lesson={lesson} position={current?.completed ? 0 : current?.position ?? 0}
            save={(position, completed, immediate) => save({ lessonId: lesson.id, position, ...(completed ? { completed } : {}) }, immediate)} />
          <LessonDetails lesson={lesson} completed={current?.completed ?? false} toggle={() => save({ lessonId: lesson.id, completed: !current?.completed })} />
          {course.lessons.length > 1 && <nav className="lesson-navigation" aria-label="Lesson navigation">
            {index > 0 ? <Link href={lessonPath(course.id, course.lessons[index - 1].id)} className="secondary">Previous lesson</Link> : <button type="button" className="secondary" disabled>Previous lesson</button>}
            {index < course.lessons.length - 1 ? <Link href={lessonPath(course.id, course.lessons[index + 1].id)} className="action">Next lesson</Link> : <button type="button" className="secondary" disabled>Next lesson</button>}
          </nav>}
        </div>
        {course.lessons.length > 1 && <aside className="panel lesson-panel"><h2>Course lessons</h2>{list}</aside>}
      </div>
    </div>
  );
}
