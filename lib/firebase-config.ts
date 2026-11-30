export const firebaseWebFields = {
  apiKey: "NEXT_PUBLIC_FIREBASE_API_KEY",
  authDomain: "NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN",
  projectId: "NEXT_PUBLIC_FIREBASE_PROJECT_ID",
  appId: "NEXT_PUBLIC_FIREBASE_APP_ID",
} as const;

export type FirebaseWebConfig = Record<keyof typeof firebaseWebFields, string>;

export function isFirebaseWebConfig(input: unknown): input is FirebaseWebConfig {
  if (typeof input !== "object" || input === null) return false;
  const fields = input as Record<string, unknown>;
  return Object.keys(firebaseWebFields).every((name) => {
    const value = fields[name];
    return typeof value === "string" && value.trim().length > 0;
  });
}
