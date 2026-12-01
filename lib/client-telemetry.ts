import type { TelemetryCategory } from "@/lib/telemetry";

export function trackClientEvent(name: string, category: TelemetryCategory, outcome?: "success" | "failure" | "simulated" | "blocked", properties?: Record<string, string | number | boolean | null>, durationMs?: number) {
  const body = JSON.stringify({ name, category, outcome, properties, durationMs });
  if (typeof navigator !== "undefined" && navigator.sendBeacon) {
    navigator.sendBeacon("/api/telemetry", new Blob([body], { type: "application/json" }));
    return;
  }
  void fetch("/api/telemetry", { method: "POST", headers: { "content-type": "application/json" }, body, keepalive: true }).catch(() => undefined);
}
