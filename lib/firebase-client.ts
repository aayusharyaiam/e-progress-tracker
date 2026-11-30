import { getApps, initializeApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { isFirebaseWebConfig } from "./firebase-config";

let loading: Promise<Auth> | undefined;

const buildConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

async function loadBrowserAuth() {
  const existing = getApps().find(({ name }) => name === "[DEFAULT]");
  if (existing) return getAuth(existing);
  if (isFirebaseWebConfig(buildConfig)) return getAuth(initializeApp(buildConfig));

  const response = await fetch("/api/firebase-config", { cache: "no-store", signal: AbortSignal.timeout(8_000) });
  if (response.status === 503) throw new Error("Sign-in is unavailable because the deployment is missing Firebase web settings.");
  if (!response.ok) throw new Error("Firebase sign-in settings couldn’t be loaded. Refresh to try again.");
  const config: unknown = await response.json();
  if (!isFirebaseWebConfig(config)) throw new Error("Firebase sign-in settings couldn’t be loaded. Refresh to try again.");
  return getAuth(initializeApp(config));
}

export function initializeBrowserAuth() {
  loading ??= loadBrowserAuth().catch((error: unknown) => {
    loading = undefined;
    throw error;
  });
  return loading;
}

export function browserAuth() {
  return getAuth();
}
