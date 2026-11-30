import { courseStats, durationEstimates, formatTime, type Lesson, type LessonProgress } from "../lib/course.mts";

export function CourseDashboard({ lessons, progress, estimates, selected, select }: {
  lessons: Lesson[];
  progress: LessonProgress[];
  estimates: boolean;
  selected: string | null;
  select(id: string): void;
}) {
  const { completed, remaining, byLesson } = courseStats(lessons, progress);
  const percent = lessons.length ? Math.round(completed / lessons.length * 100) : 0;
  const duration = estimates ? durationEstimates(lessons, progress) : null;

  return (
    <div className="mt-8 grid gap-4 xl:grid-cols-[minmax(15rem,0.75fr)_minmax(0,1.25fr)]">
      <section className="panel p-5" aria-labelledby="course-progress">
        <h3 id="course-progress" className="text-lg font-semibold">Course progress</h3>
        <div className="mt-5 flex items-center gap-5">
          <div className="progress-ring" style={{ background: `conic-gradient(var(--accent) ${percent}%, var(--line) 0)` }} aria-hidden="true">
            <span>{percent}%</span>
          </div>
          <div>
            <p className="font-semibold">{completed} complete</p>
            <p className="muted">{remaining.length} remaining</p>
          </div>
        </div>
        {duration && <div className="mt-6 border-t border-[var(--line)] pt-4">
          <dl className="grid grid-cols-2 gap-3">
            <div><dt className="muted">Total runtime</dt><dd className="font-semibold">{formatTime(duration.seconds)}</dd></div>
            <div><dt className="muted">Average length</dt><dd className="font-semibold">{formatTime(duration.average)}</dd></div>
          </dl>
          <table className="mt-4 w-full text-left text-sm">
            <caption className="mb-2 text-left font-semibold">Watch time estimates</caption>
            <thead className="muted"><tr><th scope="col">Speed</th><th scope="col">Total</th><th scope="col">Remaining</th></tr></thead>
            <tbody>{[1, 1.5, 1.75].map((speed) => <tr key={speed}>
              <th scope="row" className="py-1">{speed}×</th>
              <td>{formatTime(duration.seconds / speed)}</td>
              <td>{formatTime(duration.remainingSeconds / speed)}</td>
            </tr>)}</tbody>
          </table>
          {duration.unknown > 0 && <p className="muted mt-2 text-sm">{duration.unknown} {duration.unknown === 1 ? "lesson has" : "lessons have"} no known duration.</p>}
          <p className="muted mt-2 text-sm">Estimates calculated by E-Progress Tracker.</p>
        </div>}
        <p className="muted mt-4 text-sm">Completion is based on your activity in E-Progress Tracker.</p>
      </section>
      <section className="panel p-5" aria-labelledby="remaining-lessons">
        <h3 id="remaining-lessons" className="text-lg font-semibold">Remaining lessons</h3>
        {remaining.length === 0 ? <p className="muted mt-3">{lessons.length ? "You’ve completed all lessons." : "No lessons are available."}</p> :
          <ol className="mt-3 max-h-80 space-y-2 overflow-y-auto">
            {remaining.map((lesson) => {
              const position = byLesson.get(lesson.id)?.position ?? 0;
              return <li key={lesson.id}>
                <button type="button" onClick={() => select(lesson.id)} aria-current={lesson.id === selected ? "true" : undefined} className="lesson-row">
                  <span className="min-w-0 break-words">{lesson.title}</span>
                  {position > 0 && <span className="muted block text-sm">In progress · {formatTime(position)}</span>}
                  {position === 0 && lesson.duration !== null && <span className="muted block text-sm">{formatTime(lesson.duration)}</span>}
                </button>
              </li>;
            })}
          </ol>}
      </section>
    </div>
  );
}
