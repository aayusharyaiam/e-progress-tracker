import { applicationDefault, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

export class Unauthorized extends Error {}

export async function requireAccount(request: Request) {
  const token = /^Bearer (\S+)$/.exec(request.headers.get("authorization") ?? "")?.[1];
  if (!token) throw new Unauthorized();
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!projectId) throw new Error("Missing Firebase project ID.");
  const app = getApps()[0] ?? initializeApp({ projectId, credential: applicationDefault() });
  try {
    return await getAuth(app).verifyIdToken(token);
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code === "auth/argument-error" || code === "auth/id-token-expired" || code === "auth/invalid-id-token") {
      throw new Unauthorized();
    }
    throw error;
  }
}
