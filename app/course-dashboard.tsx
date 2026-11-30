import { courseStats, durationEstimates, formatTime, playbackSpeeds, type Lesson, type LessonProgress } from "../lib/course";

export function CourseDashboard({ lessons, progress, estimates }: {
  lessons: Lesson[];
  progress: LessonProgress[];
  estimates: boolean;
}) {
  const { completed, remaining } = courseStats(lessons, progress);
  const completedShare = lessons.length ? completed / lessons.length * 100 : 0;
  const duration = estimates ? durationEstimates(lessons, progress) : null;
  const knownDuration = duration && duration.unknown < lessons.length;

  return (
    <section className="panel course-dashboard" aria-labelledby="course-progress">
      <header className="course-dashboard-heading">
        <h2 id="course-progress">Course progress</h2>
        <p>{completed} of {lessons.length} lessons complete</p>
      </header>
      <div className="completion-chart">
        <div className="completion-pie" style={{
          background: lessons.length
            ? `conic-gradient(var(--accent) 0 ${completedShare}%, var(--chart-remaining) ${completedShare}% 100%)`
            : "var(--line)",
        }} aria-hidden="true" />
        <dl className="completion-legend">
          <div><dt><span className="legend-swatch legend-completed" aria-hidden="true" />Completed</dt><dd>{completed}</dd></div>
          <div><dt><span className="legend-swatch legend-remaining" aria-hidden="true" />Remaining</dt><dd>{remaining.length}</dd></div>
        </dl>
      </div>
      {knownDuration && <section className="playlist-stats" aria-labelledby="playlist-stats">
        <h3 id="playlist-stats">Playlist stats</h3>
        <dl className="runtime-stats">
          <div><dt>Total video length</dt><dd>{formatTime(duration.seconds)}</dd></div>
          <div><dt>Average video length</dt><dd>{formatTime(duration.average)}</dd></div>
        </dl>
        <table className="speed-estimates">
          <caption>Estimated watch time</caption>
          <thead><tr><th scope="col">Playback speed</th><th scope="col">Full course</th><th scope="col">Time left</th></tr></thead>
          <tbody>{playbackSpeeds.map((speed) => <tr key={speed}>
            <th scope="row">{speed}×</th>
            <td>{formatTime(duration.seconds / speed)}</td>
            <td>{formatTime(duration.remainingSeconds / speed)}</td>
          </tr>)}</tbody>
        </table>
        {duration.unknown > 0 && <p className="muted text-sm">{duration.unknown} {duration.unknown === 1 ? "video has" : "videos have"} no known duration.</p>}
        <p className="muted text-sm">Estimates calculated by E-Progress Tracker.</p>
      </section>}
    </section>
  );
}
