import { randomUUID } from "node:crypto";
import { requireAccount, Unauthorized } from "../../../lib/account";
import { parseSource, type Course } from "../../../lib/course.ts";
import { database } from "../../../lib/db.ts";
import { courseMetadata, YouTubeMissing } from "../../../lib/youtube.ts";

function failure(error: unknown) {
  if (error instanceof Unauthorized) return Response.json({ error: "Sign in to continue." }, { status: 401 });
  if (error instanceof YouTubeMissing) return Response.json({ error: "This video or playlist could not be found on YouTube." }, { status: 404 });
  return Response.json({ error: "The course library is temporarily unavailable." }, { status: 503 });
}

type SavedCourse = Pick<Course, "id" | "sourceId" | "kind" | "lastPlayedAt" | "resumeLessonId">;

export async function GET(request: Request) {
  try {
    const { uid } = await requireAccount(request);
    const sql = database();
    const rows = await sql`SELECT c.id, c.source_id AS "sourceId", c.kind,
      previous.last_played_at AS "lastPlayedAt",
      CASE WHEN NOT previous.completed THEN previous.lesson_id END AS "resumeLessonId"
      FROM courses c
      LEFT JOIN LATERAL (
        SELECT p.last_played_at, p.lesson_id, p.completed FROM lesson_progress p
        WHERE p.course_id = c.id AND p.last_played_at IS NOT NULL ORDER BY p.last_played_at DESC, p.lesson_id LIMIT 1
      ) previous ON true
      WHERE c.firebase_uid = ${uid} ORDER BY c.imported_at DESC, c.id` as SavedCourse[];
    const courses = await Promise.all(rows.map(async (course) => {
      try {
        const metadata = await courseMetadata({ kind: course.kind, id: course.sourceId });
        const resumeLessonId = metadata.lessons.some(({ id }) => id === course.resumeLessonId) ? course.resumeLessonId : null;
        return { ...course, ...metadata, resumeLessonId };
      } catch (error) {
        const unavailable = error instanceof YouTubeMissing;
        return { ...course, title: unavailable ? "Unavailable YouTube course" : "YouTube metadata unavailable", lessons: [] };
      }
    }));
    return Response.json(courses);
  } catch (error) {
    return failure(error);
  }
}

export async function POST(request: Request) {
  try {
    const { uid } = await requireAccount(request);
    const body = await request.json().catch(() => null);
    const source = typeof body?.url === "string" && body.url.length <= 2048 ? parseSource(body.url) : null;
    if (!source) return Response.json({ error: "Paste a valid YouTube playlist or video link." }, { status: 400 });

    const sql = database();
    const imported = await courseMetadata(source);
    const [course] = await sql`INSERT INTO courses (id, firebase_uid, source_id, kind)
      VALUES (${randomUUID()}, ${uid}, ${source.id}, ${source.kind})
      ON CONFLICT (firebase_uid, kind, source_id) DO UPDATE SET source_id = EXCLUDED.source_id
      RETURNING id, source_id AS "sourceId", kind`;
    return Response.json({ ...course, ...imported }, { status: 201 });
  } catch (error) {
    return failure(error);
  }
}
