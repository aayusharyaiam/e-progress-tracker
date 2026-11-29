import { readdir, readFile } from "node:fs/promises";
import { database } from "../lib/db.mts";

const directory = new URL("../db/", import.meta.url);
const url = process.env.DATABASE_URL_UNPOOLED;
if (!url) throw new Error("DATABASE_URL_UNPOOLED is required for migrations.");
const sql = database(url);
try {
  for (const file of (await readdir(directory)).filter((name) => name.endsWith(".sql")).sort()) {
    await sql.query(await readFile(new URL(file, directory), "utf8"));
    console.log(`Applied ${file}`);
  }
} catch (error) {
  console.error("Migration failed:", (error as { code?: string }).code ?? "connection or SQL error");
  process.exitCode = 1;
}
