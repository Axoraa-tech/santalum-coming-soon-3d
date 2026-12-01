"use client";

import { useState } from "react";
import { circle } from "@/lib/content";

export default function CircleForm() {
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    setState("sending");
    setError("");
    try {
      const res = await fetch("/api/circle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Something went wrong. Please try again.");
      setState("done");
    } catch (err) {
      setError((err as Error).message);
      setState("error");
    }
  }

  if (state === "done") {
    return (
      <p className="form__done" role="status">
        {circle.success}
      </p>
    );
  }

  return (
    <form className="form" onSubmit={onSubmit} noValidate={false}>
      <label className="field">
        <span>First name</span>
        <input name="firstName" autoComplete="given-name" required maxLength={80} />
      </label>
      <label className="field">
        <span>Email</span>
        <input name="email" type="email" autoComplete="email" required maxLength={160} />
      </label>
      <label className="field">
        <span>
          WhatsApp <em>optional</em>
        </span>
        <input name="whatsapp" type="tel" autoComplete="tel" inputMode="tel" maxLength={24} />
      </label>
      {/* honeypot */}
      <input className="hp" name="company" tabIndex={-1} autoComplete="off" aria-hidden />
      <button className="btn btn--solid" type="submit" disabled={state === "sending"}>
        {state === "sending" ? "Joining…" : circle.cta}
      </button>
      {state === "error" && (
        <p className="form__error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
