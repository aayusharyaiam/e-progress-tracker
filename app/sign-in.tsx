"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  createUserWithEmailAndPassword, FacebookAuthProvider, GoogleAuthProvider,
  onAuthStateChanged, RecaptchaVerifier, signInWithEmailAndPassword, signInWithPhoneNumber,
  signInWithPopup, signOut, type ConfirmationResult, type User,
} from "firebase/auth";
import { browserAuth } from "../lib/firebase-client";
import { Library } from "./library";
import { Reveal } from "./motion";

type Method = "email" | "phone";
const inputClass = "field";
const buttonClass = "action";

export function SignIn({ estimates }: { estimates: boolean }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [name, setName] = useState("");
  const [needsName, setNeedsName] = useState(false);
  const [method, setMethod] = useState<Method>("email");
  const [register, setRegister] = useState(false);
  const [confirmation, setConfirmation] = useState<ConfirmationResult | null>(null);
  const captcha = useRef<RecaptchaVerifier | null>(null);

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

  useEffect(() => () => captcha.current?.clear(), []);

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
      const social = account.providerData.some(({ providerId }) => providerId === "google.com" || providerId === "facebook.com");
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
      const auth = browserAuth();
      if (method === "email") {
        const signIn = register ? createUserWithEmailAndPassword : signInWithEmailAndPassword;
        await signIn(auth, String(data.get("email")), String(data.get("password")));
      } else if (confirmation) {
        await confirmation.confirm(String(data.get("code")));
        setConfirmation(null);
      } else {
        captcha.current ??= new RecaptchaVerifier(auth, "phone-captcha", { size: "invisible" });
        try {
          setConfirmation(await signInWithPhoneNumber(auth, String(data.get("phone")), captcha.current));
        } catch (error) {
          captcha.current.clear();
          captcha.current = null;
          throw error;
        }
      }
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
            <button type="button" className={inputClass} disabled={busy} onClick={() => void run(() => signInWithPopup(browserAuth(), new FacebookAuthProvider()))}>Continue with Facebook</button>
          </div>
          <div className="method-tabs">
            <button type="button" disabled={busy} aria-pressed={method === "email"} onClick={() => setMethod("email")}>Email</button>
            <button type="button" disabled={busy} aria-pressed={method === "phone"} onClick={() => setMethod("phone")}>Phone</button>
          </div>
          <form className="grid gap-3" onSubmit={submit}>
            {method === "email" ? <>
              <label className="grid gap-2">Email<input className={inputClass} name="email" type="email" autoComplete="email" required /></label>
              <label className="grid gap-2">Password<input className={inputClass} name="password" type="password" autoComplete={register ? "new-password" : "current-password"} required /></label>
            </> : confirmation ? (
              <label className="grid gap-2">Verification code<input className={inputClass} name="code" autoComplete="one-time-code" inputMode="numeric" required /></label>
            ) : (
              <label className="grid gap-2">Phone number with country code<input className={inputClass} name="phone" type="tel" autoComplete="tel" placeholder="+91…" required /></label>
            )}
            <button className={buttonClass} disabled={busy}>{method === "email" ? register ? "Create account" : "Sign in" : confirmation ? "Verify code" : "Send code"}</button>
          </form>
          {method === "email" && <button type="button" className="font-semibold text-indigo-700" disabled={busy} onClick={() => setRegister(!register)}>{register ? "Use an existing account" : "Create an account"}</button>}
        </Reveal>
      ))}
      <div id="phone-captcha" />
      {message && <p role="status" className="text-slate-700">{message}</p>}
    </section>
  );
}
