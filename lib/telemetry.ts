export type TelemetryCategory = "chat" | "feedback" | "action" | "source" | "security" | "system";
export type TelemetryEvent = {
  name: string;
  category: TelemetryCategory;
  outcome?: "success" | "failure" | "simulated" | "blocked";
  durationMs?: number;
  actorId?: string;
  requestId?: string;
  properties?: Record<string, string | number | boolean | null>;
  at?: string;
};

type StoredEvent = Required<Pick<TelemetryEvent, "name" | "category" | "at">> & Omit<TelemetryEvent, "name" | "category" | "at">;
declare global {
  // eslint-disable-next-line no-var
  var __askRevantageTelemetry: StoredEvent[] | undefined;
}
const memory = globalThis.__askRevantageTelemetry || [];
globalThis.__askRevantageTelemetry = memory;

function safeProperties(properties: TelemetryEvent["properties"]) {
  if (!properties) return undefined;
  return Object.fromEntries(Object.entries(properties).slice(0, 20).map(([key, value]) => [key.slice(0, 64), typeof value === "string" ? value.slice(0, 200) : value]));
}

export async function recordEvent(event: TelemetryEvent) {
  const stored: StoredEvent = { ...event, name: event.name.slice(0, 80), category: event.category, at: event.at || new Date().toISOString(), actorId: event.actorId?.slice(0, 120), requestId: event.requestId?.slice(0, 120), properties: safeProperties(event.properties) };
  memory.push(stored);
  if (memory.length > 1000) memory.splice(0, memory.length - 1000);
  const sink = process.env.TELEMETRY_SINK_URL;
  if (!sink) return { persisted: false as const };
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (process.env.TELEMETRY_SINK_TOKEN) headers.authorization = `Bearer ${process.env.TELEMETRY_SINK_TOKEN}`;
  try {
    const response = await fetch(sink, { method: "POST", headers, body: JSON.stringify(stored), signal: AbortSignal.timeout(5000), cache: "no-store" });
    if (!response.ok) throw new Error(`sink status ${response.status}`);
    return { persisted: true as const };
  } catch (error) {
    console.error("Telemetry sink unavailable", error instanceof Error ? error.message : "unknown");
    return { persisted: false as const };
  }
}

export function telemetryInsights() {
  const totals = new Map<string, number>();
  for (const event of memory) totals.set(event.name, (totals.get(event.name) || 0) + 1);
  const failures = memory.filter((event) => event.outcome === "failure" || event.outcome === "blocked").length;
  const last24Hours = memory.filter((event) => Date.parse(event.at) >= Date.now() - 24 * 60 * 60 * 1000).length;
  return {
    storage: process.env.TELEMETRY_SINK_URL ? "central-sink" : "server-memory-prototype",
    events: memory.length,
    last24Hours,
    failures,
    topEvents: [...totals.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([name, count]) => ({ name, count })),
  };
}
