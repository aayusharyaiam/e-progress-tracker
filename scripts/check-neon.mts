import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { DeleteObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { database } from "../lib/db.mts";
import { objectStorage } from "../lib/storage.mts";

async function checkPostgres() {
  const sql = database();
  const [result] = await sql`SELECT 1 AS connected`;
  if (result?.connected !== 1) throw new Error("Unexpected Postgres probe result.");
  console.log("Neon Postgres: SELECT 1 passed.");

  if (process.argv.includes("--migrate")) {
    const migration = await readFile(new URL("../db/001_accounts.sql", import.meta.url), "utf8");
    const migrationUrl = process.env.DATABASE_URL_UNPOOLED;
    if (!migrationUrl) throw new Error("DATABASE_URL_UNPOOLED is required for migrations.");
    await database(migrationUrl).query(migration);
    console.log("Neon Postgres: profiles migration applied.");
  }
  await sql`SELECT firebase_uid FROM profiles LIMIT 0`;
  console.log("Neon Postgres: app profile schema is accessible.");
}

async function checkStorage() {
  const { client, bucket, signedReadUrl } = objectStorage();
  const key = `smoke-tests/${randomUUID()}.txt`;
  const body = randomUUID();
  const object = { Bucket: bucket, Key: key };
  try {
    await client.send(new PutObjectCommand({ ...object, Body: body, ContentType: "text/plain" }), { abortSignal: AbortSignal.timeout(15_000) });
    try {
      const response = await fetch(await signedReadUrl(key), { signal: AbortSignal.timeout(15_000) });
      if (!response.ok || await response.text() !== body) throw new Error("Unexpected signed read result.");
    } finally {
      await client.send(new DeleteObjectCommand(object), { abortSignal: AbortSignal.timeout(15_000) });
    }
    console.log("Neon Object Storage: upload, signed read, and cleanup passed.");
  } finally {
    client.destroy();
  }
}

const checks = [["Postgres", checkPostgres], ["Object Storage", checkStorage]] as const;
await Promise.all(checks.map(async ([service, check]) => {
  try {
    await check();
  } catch (error) {
    const failure = error as { name?: string; code?: string; cause?: { code?: string } };
    console.error(`Neon ${service} failed: ${failure.cause?.code ?? failure.code ?? failure.name ?? "unknown error"}.`);
    process.exitCode = 1;
  }
}));
