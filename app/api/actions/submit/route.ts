import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ActionType = "ticket" | "leave" | "cab";
const requiredFields: Record<ActionType, string[]> = {
  ticket: ["service", "issueType", "summary", "description", "urgency"],
  leave: ["leaveType", "startDate", "endDate", "reason", "handover"],
  cab: ["tripType", "tripDate", "pickupTime", "pickupLocation", "dropLocation", "phone"],
};

function webhookFor(actionType: ActionType) {
  if (actionType === "ticket") return process.env.POWER_AUTOMATE_HR_IT_WEBHOOK_URL || process.env.POWER_AUTOMATE_ACTION_WEBHOOK_URL;
  if (actionType === "leave") return process.env.POWER_AUTOMATE_LEAVE_WEBHOOK_URL || process.env.POWER_AUTOMATE_ACTION_WEBHOOK_URL;
  return process.env.POWER_AUTOMATE_CAB_WEBHOOK_URL || process.env.POWER_AUTOMATE_ACTION_WEBHOOK_URL;
}

function referenceFor(actionType: ActionType) {
  const prefix = actionType === "ticket" ? "TKT" : actionType === "leave" ? "LEV" : "CAB";
  return `${prefix}-${new Date().toISOString().slice(0, 10).replaceAll("-", "")}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null) as { actionType?: ActionType; confirmed?: boolean; data?: Record<string, unknown> } | null;
  if (!body || !body.actionType || !Object.hasOwn(requiredFields, body.actionType)) return NextResponse.json({ error: "Unknown action type." }, { status: 400 });
  if (body.confirmed !== true) return NextResponse.json({ error: "Explicit confirmation is required before submission." }, { status: 400 });
  const data = body.data && typeof body.data === "object" ? body.data : {};
  const missing = requiredFields[body.actionType].filter((field) => typeof data[field] !== "string" || !(data[field] as string).trim());
  if (missing.length) return NextResponse.json({ error: `Complete the required fields: ${missing.join(", ")}.` }, { status: 400 });
  if (body.actionType === "leave" && String(data.endDate) < String(data.startDate)) return NextResponse.json({ error: "End date must be on or after the start date." }, { status: 400 });

  const reference = referenceFor(body.actionType);
  const webhook = webhookFor(body.actionType);
  if (!webhook) return NextResponse.json({ ok: true, simulated: true, reference }, { headers: { "cache-control": "no-store" } });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12_000);
  try {
    const headers: Record<string, string> = { "content-type": "application/json" };
    if (process.env.POWER_AUTOMATE_WEBHOOK_AUTH_TOKEN) headers.authorization = `Bearer ${process.env.POWER_AUTOMATE_WEBHOOK_AUTH_TOKEN}`;
    const response = await fetch(webhook, {
      method: "POST", headers, signal: controller.signal, cache: "no-store",
      body: JSON.stringify({ source: "Ask Revantage", version: "5.0.0", actionType: body.actionType, reference, confirmedAt: new Date().toISOString(), requester: { displayName: "Shruti Gupta" }, data }),
    });
    if (!response.ok) {
      console.error("Power Automate action webhook failed", body.actionType, response.status);
      return NextResponse.json({ error: "The configured workflow could not accept the request. Nothing was submitted." }, { status: 502 });
    }
    const result = await response.json().catch(() => ({})) as { reference?: string };
    return NextResponse.json({ ok: true, simulated: false, reference: result.reference || reference }, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    console.error("Power Automate action webhook error", body.actionType, error instanceof Error ? error.name : "unknown");
    return NextResponse.json({ error: "The configured workflow is unavailable. Nothing was submitted." }, { status: 502 });
  } finally {
    clearTimeout(timer);
  }
}
