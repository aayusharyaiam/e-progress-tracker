import { firebaseWebFields, isFirebaseWebConfig } from "../../../lib/firebase-config";

export const dynamic = "force-dynamic";

export function GET() {
  const headers = { "Cache-Control": "no-store" };
  const entries = Object.entries(firebaseWebFields);
  // Computed lookups read the running service's environment even when the build had no Firebase values.
  const config = Object.fromEntries(entries.map(([field, variable]) => [field, process.env[variable]?.trim()]));
  if (!isFirebaseWebConfig(config)) {
    const missing = entries.filter(([field]) => !config[field]).map(([, variable]) => variable);
    return Response.json({ error: "Firebase web configuration is incomplete.", missing }, { status: 503, headers });
  }
  return Response.json(config, { headers });
}
