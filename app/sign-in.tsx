"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  createUserWithEmailAndPassword, GoogleAuthProvider,
  onAuthStateChanged, signInWithEmailAndPassword,
  signInWithPopup, signOut, type User,
} from "firebase/auth";
import { browserAuth } from "../lib/firebase-client";
import { Library } from "./library";
import { Reveal } from "./motion";

const inputClass = "field";
const buttonClass = "action";

export function SignIn({ estimates }: { estimates: boolean }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [name, setName] = useState("");
  const [needsName, setNeedsName] = useState(false);
  const [register, setRegister] = useState(false);

  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | undefined;
    void Promise.resolve().then(() => {
      if (!active) return;
      unsubscribe = onAuthStateChanged(browserAuth(), (account) => {
        setUser(account);
        setName("");
        setNeedsName(false);
        setReady(true);
      });
    }).catch(() => {
      if (active) setMessage("Sign-in requires Firebase web configuration.");
    });
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);


  async function profile(account: User, displayName?: string, signal?: AbortSignal) {
    const response = await fetch("/api/profile", {
      method: displayName === undefined ? "GET" : "PUT",
      headers: { Authorization: `Bearer ${await account.getIdToken()}`, "Content-Type": "application/json" },
      body: displayName === undefined ? undefined : JSON.stringify({ displayName }),
      signal,
    });
    if (!response.ok) throw new Error("Could not load or save your profile. Try again.");
    return (await response.json()).displayName as string | null;
  }

  useEffect(() => {
    if (!user) return;
    const controller = new AbortController();
    async function load(account: User) {
      const saved = await profile(account, undefined, controller.signal);
      if (saved) return setName(saved);
      const social = account.providerData.some(({ providerId }) => providerId === "google.com");
      if (social) setName(await profile(account, account.displayName ?? "Learner", controller.signal) ?? "");
      else setNeedsName(true);
    }
    void load(user).catch(() => {
      if (!controller.signal.aborted) setMessage("Your profile is temporarily unavailable.");
    });
    return () => controller.abort();
  }, [user]);

  async function run(action: () => Promise<unknown>) {
    setMessage("");
    setBusy(true);
    try {
      await action();
    } catch (error) {
      const code = (error as { code?: string }).code;
      setMessage(code === "auth/operation-not-allowed"
        ? "This sign-in method has not been enabled in Firebase."
        : "That request could not be completed. Check your details and try again.");
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    void run(async () => {
      const signIn = register ? createUserWithEmailAndPassword : signInWithEmailAndPassword;
      await signIn(browserAuth(), String(data.get("email")), String(data.get("password")));
    });
  }

  return (
    <section id="account" aria-label="Account">
      {!user && <div className="welcome">
        <div className="welcome-copy">
          <p className="welcome-label">Your YouTube study workspace</p>
          <h1>Pick up where you left off.</h1>
          <p className="welcome-description">Save playlists and one-shot lectures, see what’s left, and resume from your last bookmark.</p>
        </div>
      </div>}
      {!ready && !message && <p role="status" className="muted mt-6">Loading your workspace…</p>}
      {ready && (user ? (
        <>
          <div className="account-bar">
            <p>{name ? `Signed in as ${name}` : "Signed in"}</p>
            <button type="button" className="header-link" disabled={busy} onClick={() => void run(() => signOut(browserAuth()))}>Sign out</button>
          </div>
          {needsName && (
            <form className="grid gap-3" onSubmit={(event) => {
              event.preventDefault();
              const displayName = String(new FormData(event.currentTarget).get("name"));
              void run(async () => {
                setName(await profile(user, displayName) ?? "");
                setNeedsName(false);
              });
            }}>
              <label className="grid gap-2">Your display name
                <input className={inputClass} name="name" autoComplete="name" maxLength={80} required />
              </label>
              <button className={buttonClass} disabled={busy}>Save name</button>
            </form>
          )}
          {name && <Library key={user.uid} user={user} estimates={estimates} />}
        </>
      ) : (
        <Reveal className="panel signin-panel">
          <h2 className="text-2xl font-semibold">Sign in to your library</h2>
          <div className="social-actions">
            <button type="button" className={inputClass} disabled={busy} onClick={() => void run(() => signInWithPopup(browserAuth(), new GoogleAuthProvider()))}>Continue with Google</button>
          </div>
          <form className="grid gap-3" onSubmit={submit}>
            <label className="grid gap-2">Email<input className={inputClass} name="email" type="email" autoComplete="email" required /></label>
            <label className="grid gap-2">Password<input className={inputClass} name="password" type="password" autoComplete={register ? "new-password" : "current-password"} required /></label>
            <button className={buttonClass} disabled={busy}>{register ? "Create account" : "Sign in"}</button>
          </form>
          <button type="button" className="font-semibold text-indigo-700" disabled={busy} onClick={() => setRegister(!register)}>{register ? "Use an existing account" : "Create an account"}</button>
        </Reveal>
      ))}
      {message && <p role="status" className="text-slate-700">{message}</p>}
    </section>
  );
}
