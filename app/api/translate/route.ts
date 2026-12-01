import { NextResponse } from "next/server";
import { enforceRateLimit, rateLimitHeaders } from "@/lib/rate-limit";
import { azureTranslationConfigured, translateOnServer } from "@/lib/server-translation";
import { recordEvent } from "@/lib/telemetry";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const languages = new Set(["en", "hi", "fr", "de", "ja", "zh"]);

export async function POST(request: Request) {
  const limit = enforceRateLimit(request, "translate", 60, 60_000);
  if (!limit.allowed) return NextResponse.json({ error: "Too many translation requests." }, { status: 429, headers: rateLimitHeaders(limit) });
  if (!azureTranslationConfigured()) return NextResponse.json({ error: "Server translation is not configured. Use the browser translation bridge or English." }, { status: 501, headers: rateLimitHeaders(limit) });
  const body = await request.json().catch(() => null) as { text?: string; from?: string; to?: string } | null;
  const text = body?.text?.trim() || "";
  if (!text || text.length > 12_000 || !body?.from || !body?.to || !languages.has(body.from) || !languages.has(body.to)) return NextResponse.json({ error: "Valid text and supported languages are required." }, { status: 400 });
  const started = Date.now();
  try {
    const translatedText = await translateOnServer(text, body.from, body.to);
    await recordEvent({ name: "translation.server", category: "system", outcome: "success", durationMs: Date.now() - started, properties: { from: body.from, to: body.to, characters: text.length } });
    return NextResponse.json({ text: translatedText, provider: "server" }, { headers: { ...rateLimitHeaders(limit), "cache-control": "no-store" } });
  } catch (error) {
    console.error("Server translation failed", error instanceof Error ? error.message : "unknown");
    await recordEvent({ name: "translation.server", category: "system", outcome: "failure", durationMs: Date.now() - started });
    return NextResponse.json({ error: "Translation is temporarily unavailable." }, { status: 502, headers: rateLimitHeaders(limit) });
  }
}
