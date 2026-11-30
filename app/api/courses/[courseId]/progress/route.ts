import { requireAccount, Unauthorized } from "../../../../../lib/account";
import { parseProgress, type Source } from "../../../../../lib/course.ts";
import { database } from "../../../../../lib/db.ts";

import { courseMetadata } from "../../../../../lib/youtube.ts";

type Context = { params: Promise<{ courseId: string }> };
const noCourse = () => Response.json({ error: "Course or lesson not found." }, { status: 404 });

async function progress(request: Request, { params }: Context) {
  try {
    const { uid } = await requireAccount(request);
    const { courseId } = await params;
    if (!/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(courseId)) return noCourse();
    const sql = database();
    if (request.method === "GET") {
      const [course, rows] = await sql.transaction([
        sql`SELECT id FROM courses WHERE id = ${courseId} AND firebase_uid = ${uid}`,
        sql`SELECT p.lesson_id AS "lessonId", p.position_seconds AS position, p.completed, p.last_played_at AS "lastPlayedAt"
          FROM lesson_progress p JOIN courses c ON c.id = p.course_id
          WHERE c.id = ${courseId} AND c.firebase_uid = ${uid}`,
      ]);
      return course.length ? Response.json(rows) : noCourse();
    }

    const update = parseProgress(await request.json().catch(() => null));
    if (!update) return Response.json({ error: "Invalid progress update." }, { status: 400 });
    const { lessonId, position, completed, observedAt } = update;
    const [course] = await sql`SELECT kind, source_id AS id FROM courses WHERE id = ${courseId} AND firebase_uid = ${uid}` as Source[];
    if (!course) return noCourse();
    const metadata = await courseMetadata(course);
    const lesson = metadata.lessons.find(({ id }) => id === lessonId);
    if (!lesson || (position !== undefined && !lesson.trackingAllowed)) return noCourse();
    const boundedPosition = position !== undefined && lesson.duration !== null ? Math.min(position, lesson.duration) : position;
    const time = new Date(observedAt).toISOString();
    const [saved] = await sql`
      INSERT INTO lesson_progress (course_id, lesson_id, position_seconds, completed, last_played_at, completion_updated_at)
      SELECT c.id, ${lessonId}, COALESCE(${boundedPosition ?? null}::integer, 0), COALESCE(${completed ?? null}::boolean, false),
        CASE WHEN ${position !== undefined} THEN ${time}::timestamptz END,
        CASE WHEN ${completed !== undefined} THEN ${time}::timestamptz END
      FROM courses c WHERE c.id = ${courseId} AND c.firebase_uid = ${uid}
      ON CONFLICT (course_id, lesson_id) DO UPDATE SET
        position_seconds = CASE WHEN EXCLUDED.last_played_at >= COALESCE(lesson_progress.last_played_at, '-infinity')
          THEN EXCLUDED.position_seconds ELSE lesson_progress.position_seconds END,
        last_played_at = GREATEST(EXCLUDED.last_played_at, lesson_progress.last_played_at),
        completed = CASE WHEN EXCLUDED.completion_updated_at >= COALESCE(lesson_progress.completion_updated_at, '-infinity')
          THEN EXCLUDED.completed ELSE lesson_progress.completed END,
        completion_updated_at = GREATEST(EXCLUDED.completion_updated_at, lesson_progress.completion_updated_at)
      RETURNING lesson_id AS "lessonId", position_seconds AS position, completed, last_played_at AS "lastPlayedAt"`;
    return saved ? Response.json(saved) : noCourse();
  } catch (error) {
    if (error instanceof Unauthorized) return Response.json({ error: "Sign in to continue." }, { status: 401 });
    return Response.json({ error: "Progress could not be synced." }, { status: 503 });
  }
}

export const GET = progress;
export const POST = progress;
