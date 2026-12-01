import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null) as { messageId?: string; rating?: "up" | "down"; reason?: string; comment?: string } | null;
  if (!body?.messageId || !body.rating) return NextResponse.json({ error: "Message and rating are required." }, { status: 400 });
  if (body.rating === "down" && !body.reason) return NextResponse.json({ error: "Choose a reason for the feedback." }, { status: 400 });
  if (body.comment && body.comment.length > 1000) return NextResponse.json({ error: "Comments are limited to 1000 characters." }, { status: 400 });

  const reference = `FDB-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  const webhook = process.env.POWER_AUTOMATE_FEEDBACK_WEBHOOK_URL;
  if (!webhook) return NextResponse.json({ ok: true, simulated: true, reference }, { headers: { "cache-control": "no-store" } });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);
  try {
    const headers: Record<string, string> = { "content-type": "application/json" };
    if (process.env.POWER_AUTOMATE_WEBHOOK_AUTH_TOKEN) headers.authorization = `Bearer ${process.env.POWER_AUTOMATE_WEBHOOK_AUTH_TOKEN}`;
    const response = await fetch(webhook, { method: "POST", headers, signal: controller.signal, cache: "no-store", body: JSON.stringify({ source: "Ask Revantage", reference, submittedAt: new Date().toISOString(), ...body }) });
    if (!response.ok) return NextResponse.json({ error: "Feedback could not be sent to the configured workflow." }, { status: 502 });
    return NextResponse.json({ ok: true, simulated: false, reference }, { headers: { "cache-control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Feedback could not be sent to the configured workflow." }, { status: 502 });
  } finally {
    clearTimeout(timer);
  }
}
