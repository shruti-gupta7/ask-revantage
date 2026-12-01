import { NextResponse } from "next/server";
import { enforceRateLimit, rateLimitHeaders } from "@/lib/rate-limit";
import { telemetryInsights } from "@/lib/telemetry";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const limit = enforceRateLimit(request, "admin-insights", 30, 60_000);
  if (!limit.allowed) return NextResponse.json({ error: "Too many requests." }, { status: 429, headers: rateLimitHeaders(limit) });
  return NextResponse.json(telemetryInsights(), { headers: { ...rateLimitHeaders(limit), "cache-control": "no-store" } });
}
