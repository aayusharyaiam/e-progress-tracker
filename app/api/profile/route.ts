import { requireAccount, Unauthorized } from "../../../lib/account";
import { database } from "../../../lib/db.mts";

export const runtime = "nodejs";

async function profile(request: Request) {
  try {
    const account = await requireAccount(request);
    const sql = database();
    if (request.method === "GET") {
      const [saved] = await sql`SELECT display_name AS "displayName" FROM profiles
        WHERE firebase_uid = ${account.uid}`;
      return Response.json({ displayName: saved?.displayName ?? null });
    }

    const body = await request.json().catch(() => null);
    const provider = account.firebase.sign_in_provider;
    const social = provider === "google.com" || provider === "facebook.com";
    const name = social ? account.name?.trim().slice(0, 80) || "Learner" : body?.displayName;
    if (typeof name !== "string" || name.trim().length < 1 || name.trim().length > 80) {
      return Response.json({ error: "Enter a display name of 1 to 80 characters." }, { status: 400 });
    }
    const [saved] = await sql`INSERT INTO profiles (firebase_uid, display_name)
      VALUES (${account.uid}, ${name.trim()}) ON CONFLICT (firebase_uid) DO UPDATE
      SET display_name = EXCLUDED.display_name RETURNING display_name AS "displayName"`;
    return Response.json(saved);
  } catch (error) {
    if (error instanceof Unauthorized) {
      return Response.json({ error: "Sign in to continue." }, { status: 401 });
    }
    return Response.json({ error: "Profile service is temporarily unavailable." }, { status: 503 });
  }
}

export const GET = profile;
export const PUT = profile;
