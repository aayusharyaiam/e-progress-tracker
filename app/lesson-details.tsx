import type { Lesson } from "../lib/course";
import { formatTime } from "../lib/course";

function count(value?: string) {
  return value && /^\d{1,20}$/.test(value) ? new Intl.NumberFormat().format(BigInt(value)) : "Unavailable";
}

export function LessonDetails({ lesson, completed, toggle }: { lesson: Lesson; completed: boolean; toggle(): void }) {
  return (
    <section className="panel video-details" aria-label="Video information">
      <div className="video-account">
        {lesson.channelTitle && <div>
          <span className="muted">YouTube creator</span>
          {lesson.channelId ? <a className="text-link" href={`https://www.youtube.com/channel/${encodeURIComponent(lesson.channelId)}`} target="_blank" rel="noreferrer">{lesson.channelTitle}</a>
            : <strong>{lesson.channelTitle}</strong>}
        </div>}
        <a href={`https://www.youtube.com/watch?v=${encodeURIComponent(lesson.videoId)}`} className="secondary" target="_blank" rel="noreferrer">Watch on YouTube</a>
      </div>
      <dl className="video-stats">
        <div><dt>Likes</dt><dd>{count(lesson.likes)}</dd></div>
        <div><dt>Dislikes</dt><dd title="Only the video owner can retrieve this count from YouTube">Private</dd></div>
        <div><dt>Views</dt><dd>{count(lesson.views)}</dd></div>
        {lesson.duration !== null && <div><dt>Duration</dt><dd>{formatTime(lesson.duration)}</dd></div>}
      </dl>
      <div className="video-actions">
        <button type="button" onClick={toggle} className={completed ? "secondary" : "action"}>
          {completed ? "Mark incomplete" : "Mark complete"}
        </button>
        <span className="muted">{completed ? "Completed" : lesson.trackingAllowed ? "Progress saves as you watch" : "Automatic bookmarks unavailable"}</span>
      </div>
    </section>
  );
}
