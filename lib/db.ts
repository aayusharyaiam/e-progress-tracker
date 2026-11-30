import { neon } from "@neondatabase/serverless";

export function database(url = process.env.DATABASE_URL) {
  if (!url) throw new Error("DATABASE_URL is required.");
  return neon(url);
}
