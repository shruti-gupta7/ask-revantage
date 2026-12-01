import { NextResponse } from "next/server";
import { enforceRateLimit, rateLimitHeaders } from "@/lib/rate-limit";
import { recordEvent, type TelemetryCategory } from "@/lib/telemetry";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const allowedCategories = new Set<TelemetryCategory>(["chat", "feedback", "action", "source", "security", "system"]);

export async function POST(request: Request) {
  const limit = enforceRateLimit(request, "telemetry", 120, 60_000);
  if (!limit.allowed) return NextResponse.json({ error: "Too many telemetry events." }, { status: 429, headers: rateLimitHeaders(limit) });
  if (Number(request.headers.get("content-length") || 0) > 16_384) return NextResponse.json({ error: "Telemetry payload is too large." }, { status: 413 });
  const body = await request.json().catch(() => null) as { name?: string; category?: TelemetryCategory; outcome?: "success" | "failure" | "simulated" | "blocked"; durationMs?: number; requestId?: string; properties?: Record<string, string | number | boolean | null> } | null;
  if (!body?.name || !body.category || !allowedCategories.has(body.category)) return NextResponse.json({ error: "A valid telemetry event name and category are required." }, { status: 400 });
  const result = await recordEvent({ name: body.name, category: body.category, outcome: body.outcome, durationMs: typeof body.durationMs === "number" ? Math.max(0, Math.min(body.durationMs, 600_000)) : undefined, requestId: body.requestId, properties: body.properties });
  return NextResponse.json({ ok: true, storage: result.persisted ? "central" : "prototype" }, { headers: { ...rateLimitHeaders(limit), "cache-control": "no-store" } });
}
