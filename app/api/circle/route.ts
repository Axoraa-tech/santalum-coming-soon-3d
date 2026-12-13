import { NextResponse } from "next/server";

// "Join the Circle" sign-ups.
// Set CIRCLE_WEBHOOK_URL on Vercel to forward each sign-up as JSON to a form/CRM service
// (e.g. a Google Apps Script web app writing to a Sheet, Zapier/Make, Formspree, HubSpot).
// Without it, sign-ups are only written to the Vercel function logs.

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  // honeypot: bots fill every field
  if (typeof body.company === "string" && body.company.length > 0) {
    return NextResponse.json({ ok: true });
  }

  const firstName = String(body.firstName ?? "").trim().slice(0, 80);
  const email = String(body.email ?? "").trim().toLowerCase().slice(0, 160);
  const whatsapp = String(body.whatsapp ?? "").replace(/[^\d+]/g, "").slice(0, 24);

  if (!firstName) return NextResponse.json({ error: "Please add your first name." }, { status: 400 });
  if (!EMAIL.test(email)) return NextResponse.json({ error: "Please add a valid email address." }, { status: 400 });

  const entry = { firstName, email, whatsapp, source: "coming-soon", at: new Date().toISOString() };
  const hook = process.env.CIRCLE_WEBHOOK_URL;

  if (hook) {
    try {
      const res = await fetch(hook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(entry),
      });
      if (!res.ok) throw new Error(`Webhook responded ${res.status}`);
      // Google Apps Script always answers 200, so it reports failures as { ok: false } in the body.
      const reply = await res.json().catch(() => null);
      if (reply && reply.ok === false) throw new Error(`Webhook rejected: ${reply.error ?? "unknown"}`);
    } catch (err) {
      console.error("[circle] webhook failed", err, entry);
      return NextResponse.json({ error: "We couldn't save that just now. Please try again." }, { status: 502 });
    }
  } else {
    console.log("[circle] signup (no CIRCLE_WEBHOOK_URL set)", JSON.stringify(entry));
  }

  return NextResponse.json({ ok: true });
}
