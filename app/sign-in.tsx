"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import {
  createUserWithEmailAndPassword, GoogleAuthProvider, onAuthStateChanged,
  signInWithEmailAndPassword, signInWithPopup, signOut, type User,
} from "firebase/auth";
import { browserAuth, initializeBrowserAuth } from "../lib/firebase-client";
import { accountFetch } from "../lib/account-client";
import { Workspace } from "./workspace";
import { aboutPath, Brand, PublicLayout } from "./navigation";
import { AboutDeveloper } from "./about-developer";
import { Guide, ProductPreview } from "./guide";

export function SignIn({ estimates }: { estimates: boolean }) {
  const showAbout = usePathname() === aboutPath;
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [name, setName] = useState("");
  const [needsName, setNeedsName] = useState(false);
  const [register, setRegister] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [profileError, setProfileError] = useState("");

  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | undefined;
    void initializeBrowserAuth().then((auth) => {
      if (!active) return;
      unsubscribe = onAuthStateChanged(auth, (account) => {
        setUser(account);
        setName("");
        setNeedsName(false);
        setProfileError("");
        setReady(true);
      });
    }).catch((error: unknown) => {
      if (!active) return;
      setMessage(error instanceof Error && error.name === "Error" && error.message.startsWith("Sign-in is unavailable")
        ? error.message
        : "Firebase sign-in couldn’t start. Refresh to try again.");
    });
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  useEffect(() => {
    if (!user) return;
    const controller = new AbortController();
    const { signal } = controller;
    const account = user;
    const path = "/api/profile";
    async function load() {
      const { displayName } = await accountFetch<{ displayName: string | null }>(account, path, { signal });
      if (signal.aborted) return;
      if (displayName) return setName(displayName);
      const { signInProvider } = await account.getIdTokenResult();
      if (signal.aborted) return;
      if (signInProvider !== "google.com") return setNeedsName(true);
      const profile = await accountFetch<{ displayName: string }>(account, path, { method: "PUT", body: "{}", signal });
      if (!signal.aborted) setName(profile.displayName);
    }
    void load().catch(() => {
      if (!signal.aborted) setProfileError("Your profile is temporarily unavailable.");
    });
    return () => controller.abort();
  }, [user, attempt]);

  async function run(action: () => Promise<unknown>) {
    setMessage("");
    setBusy(true);
    try {
      await action();
    } catch (error) {
      const code = (error as { code?: string }).code;
      setMessage(code === "auth/operation-not-allowed"
        ? "This sign-in method is unavailable."
        : "That request could not be completed. Check your details and try again.");
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ready || busy) return;
    const data = new FormData(event.currentTarget);
    void run(async () => {
      const signIn = register ? createUserWithEmailAndPassword : signInWithEmailAndPassword;
      await signIn(browserAuth(), String(data.get("email")), String(data.get("password")));
    });
  }

  if (user && !needsName && !profileError) return (
    <Workspace key={user.uid} user={user} name={name} estimates={estimates} signOut={() => void run(() => signOut(browserAuth()))} />
  );

  if (user) return (
    <main id="main-content" tabIndex={-1} className="account-gate">
      <Brand />
      <section className="panel signin-panel">
        <h1>{needsName ? "Set up your profile" : "Couldn’t load your profile"}</h1>
        {needsName && (
          <form className="form-stack" onSubmit={(event) => {
            event.preventDefault();
            const displayName = String(new FormData(event.currentTarget).get("name"));
            void run(async () => {
              const profile = await accountFetch<{ displayName: string }>(user, "/api/profile", { method: "PUT", body: JSON.stringify({ displayName }) });
              setName(profile.displayName);
              setNeedsName(false);
            });
          }}>
            <label>Your display name<input className="field" name="name" autoComplete="name" maxLength={80} required /></label>
            <button className="action" disabled={busy}>Save name</button>
          </form>
        )}
        {(message || profileError) && <p className="inline-error" role="status">{message || profileError}</p>}
        {profileError && <button type="button" className="secondary" onClick={() => {
          setMessage("");
          setProfileError("");
          setAttempt((previous) => previous + 1);
        }}>Try again</button>}
        <button type="button" className="text-link" disabled={busy} onClick={() => void run(() => signOut(browserAuth()))}>Sign out</button>
      </section>
    </main>
  );

  if (showAbout) return (
    <PublicLayout about>
      <main id="main-content" tabIndex={-1} className="public-about-main"><AboutDeveloper /></main>
    </PublicLayout>
  );

  return (
    <PublicLayout>
      <main id="main-content" tabIndex={-1}>
        <section className="landing-hero">
          <div className="landing-copy">
            <h1>Pick up where<br />you left off<span>.</span></h1>
            <p>Save YouTube playlists and long lectures in one library. See what’s left to watch and resume at your saved timestamp.</p>
            <a className="action" href="#sign-in">Open your study library</a>
          </div>
          <ProductPreview />
        </section>
        <Guide />
        <section id="sign-in" className="landing-auth">
          <div><h2 className="landing-section-title">Your library starts here.</h2><p>Sign in to save courses and sync your progress.</p></div>
          <div className="panel signin-panel">
            <h2>{register ? "Create an account" : "Sign in"}</h2>
            <button type="button" className="secondary google-action" disabled={!ready || busy}
              onClick={() => void run(() => signInWithPopup(browserAuth(), new GoogleAuthProvider()))}>
              <span aria-hidden="true">G</span> Continue with Google
            </button>
            <form className="form-stack" onSubmit={submit}>
              <label>Email<input className="field" name="email" type="email" autoComplete="email" required /></label>
              <label>Password<input className="field" name="password" type="password" minLength={register ? 6 : undefined} autoComplete={register ? "new-password" : "current-password"} required /></label>
              <button className="action" disabled={!ready || busy}>{busy ? "Please wait…" : register ? "Create account" : "Sign in with email"}</button>
            </form>
            <button type="button" className="text-link" disabled={busy} onClick={() => { setMessage(""); setRegister(!register); }}>{register ? "Sign in to an existing account" : "Create an account"}</button>
            {message && <p className="inline-error" role="status">{message}</p>}
          </div>
        </section>
      </main>
    </PublicLayout>
  );
}
