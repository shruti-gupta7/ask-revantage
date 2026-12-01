import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const configured = Boolean(process.env.SOURCE_GATEWAY_URL);
  return NextResponse.json({ configured, sources: [], mode: configured ? "gateway" : "prototype", message: configured ? "The approved permission-enforcing source gateway is configured." : "Connector choices remain a browser-only prototype until SOURCE_GATEWAY_URL is approved and configured." }, { headers: { "cache-control": "no-store" } });
}

export async function POST() {
  return NextResponse.json({ error: "Source creation is intentionally disabled. Configure and govern sources in the approved gateway." }, { status: 501, headers: { "cache-control": "no-store" } });
}
