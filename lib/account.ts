import { applicationDefault, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { firebaseWebFields } from "./firebase-config";

export class Unauthorized extends Error {}

export async function requireAccount(request: Request) {
  const token = /^Bearer (\S+)$/.exec(request.headers.get("authorization") ?? "")?.[1];
  if (!token) throw new Unauthorized();
  const projectId = process.env[firebaseWebFields.projectId]?.trim();
  if (!projectId) throw new Error("Missing Firebase project ID.");
  const app = getApps()[0] ?? initializeApp({ projectId, credential: applicationDefault() });
  try {
    const account = await getAuth(app).verifyIdToken(token);
    if (!["google.com", "password"].includes(account.firebase.sign_in_provider)) throw new Unauthorized();
    return account;
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code === "auth/argument-error" || code === "auth/id-token-expired" || code === "auth/invalid-id-token") {
      throw new Unauthorized();
    }
    throw error;
  }
}
