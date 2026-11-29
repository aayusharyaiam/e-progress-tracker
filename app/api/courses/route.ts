import { randomUUID } from "node:crypto";
import { requireAccount, Unauthorized } from "../../../lib/account";
import { parseSource } from "../../../lib/course.mts";
import { database } from "../../../lib/db.mts";
import { importYouTube, YouTubeMissing } from "../../../lib/youtube.mts";

function failure(error: unknown) {
  if (error instanceof Unauthorized) return Response.json({ error: "Sign in to continue." }, { status: 401 });
  if (error instanceof YouTubeMissing) return Response.json({ error: "This video or playlist could not be found on YouTube." }, { status: 404 });
  return Response.json({ error: "The course library is temporarily unavailable." }, { status: 503 });
}

export async function GET(request: Request) {
  try {
    const { uid } = await requireAccount(request);
    const sql = database();
    return Response.json(await sql`SELECT id, source_id AS "sourceId", kind, title, lessons FROM courses
      WHERE firebase_uid = ${uid} ORDER BY imported_at DESC`);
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
    const [existing] = await sql`SELECT id, source_id AS "sourceId", kind, title, lessons FROM courses
      WHERE firebase_uid = ${uid} AND kind = ${source.kind} AND source_id = ${source.id}`;
    if (existing) return Response.json(existing);

    const imported = await importYouTube(source);
    const [course] = await sql`INSERT INTO courses (id, firebase_uid, source_id, kind, title, lessons)
      VALUES (${randomUUID()}, ${uid}, ${source.id}, ${source.kind}, ${imported.title}, ${JSON.stringify(imported.lessons)}::jsonb)
      ON CONFLICT (firebase_uid, kind, source_id) DO UPDATE SET source_id = EXCLUDED.source_id
      RETURNING id, source_id AS "sourceId", kind, title, lessons`;
    return Response.json(course, { status: 201 });
  } catch (error) {
    return failure(error);
  }
}
