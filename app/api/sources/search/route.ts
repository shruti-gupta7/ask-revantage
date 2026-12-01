import { NextResponse } from "next/server";
import { searchSourceGateway } from "@/lib/graph";
import { enforceRateLimit, rateLimitHeaders } from "@/lib/rate-limit";
import { recordEvent } from "@/lib/telemetry";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const limit = enforceRateLimit(request, "source-search", 30, 60_000);
  if (!limit.allowed) return NextResponse.json({ error: "Too many source searches." }, { status: 429, headers: rateLimitHeaders(limit) });
  const body = await request.json().catch(() => null) as { query?: string } | null;
  const query = body?.query?.trim() || "";
  if (query.length < 2 || query.length > 100) return NextResponse.json({ error: "Enter a source query between 2 and 100 characters." }, { status: 400 });
  const started = Date.now();
  try {
    const result = await searchSourceGateway(query, request.headers.get("x-request-id") || undefined);
    await recordEvent({ name: "source.search", category: "source", outcome: result.mode === "live" ? "success" : "simulated", durationMs: Date.now() - started, properties: { resultCount: result.documents.length, mode: result.mode } });
    return NextResponse.json(result, { headers: { ...rateLimitHeaders(limit), "cache-control": "no-store" } });
  } catch (error) {
    await recordEvent({ name: "source.search", category: "source", outcome: "failure", durationMs: Date.now() - started });
    console.error("Permission-aware source gateway search failed", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "The approved knowledge-source gateway is unavailable." }, { status: 502, headers: rateLimitHeaders(limit) });
  }
}
