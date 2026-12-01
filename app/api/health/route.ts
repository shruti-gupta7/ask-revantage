import { NextResponse } from "next/server";
import { safeRuntimeStatus } from "@/lib/runtime-config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ ok: true, service: "ask-revantage", checkedAt: new Date().toISOString(), ...safeRuntimeStatus() }, { headers: { "cache-control": "no-store, max-age=0" } });
}
