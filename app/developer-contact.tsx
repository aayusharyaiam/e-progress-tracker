"use client";

import { useState, type FormEvent } from "react";
import { contactLimits } from "../lib/contact-limits";
import { developer } from "../lib/developer";

type Result = { kind: "sending" | "sent" | "error"; detail: string };

export function DeveloperContact() {
  const [result, setResult] = useState<Result | null>(null);
  const sending = result?.kind === "sending";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    const form = event.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    setResult({ kind: "sending", detail: "Sending message…" });
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(fields),
        signal: AbortSignal.timeout(15_000),
      });
      const reply = await response.json() as { success?: boolean; error?: string };
      if (!response.ok || !reply.success) throw new Error(reply.error ?? "Your message couldn’t be sent. Try again or email me directly.");
      form.reset();
      setResult({ kind: "sent", detail: "Message submitted. Thanks for getting in touch." });
    } catch (error) {
      setResult({
        kind: "error",
        detail: error instanceof Error && error.name === "Error" && error.message
          ? error.message : "Your message couldn’t be sent. Try again or email me directly.",
      });
    }
  }

  return (
    <section id="message-me" className="developer-story developer-contact" aria-labelledby="message-me-title">
      <h2 id="message-me-title">Message me</h2>
      <p>Send feedback about the tracker or ask me a question. I’ll use your email to reply.</p>
      <form className="form-stack" onSubmit={submit} aria-busy={sending}>
        <div className="contact-fields">
          <label>Name<input className="field" name="name" autoComplete="name" maxLength={contactLimits.name} required /></label>
          <label>Email<input className="field" name="email" type="email" autoComplete="email" maxLength={contactLimits.email} required /></label>
        </div>
        <label>Message<textarea className="field" name="message" rows={5} maxLength={contactLimits.message} required /></label>
        <div hidden aria-hidden="true"><input name="website" tabIndex={-1} autoComplete="off" /></div>
        <div className="contact-actions">
          <button className="action" disabled={sending}>{sending ? "Sending…" : "Send message"}</button>
          <a href={`mailto:${developer.email}`} className="text-link">Email me directly</a>
        </div>
      </form>
      {result && <p className={result.kind === "error" ? "contact-error" : "contact-status"} role={result.kind === "error" ? "alert" : "status"}>
        {result.detail}
      </p>}
    </section>
  );
}
