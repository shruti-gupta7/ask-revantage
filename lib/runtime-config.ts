function enabled(value: string | undefined) {
  return ["1", "true", "yes", "on"].includes((value || "").toLowerCase());
}

export function safeRuntimeStatus() {
  const sourceGatewayReady = Boolean(process.env.SOURCE_GATEWAY_URL);
  const telemetryReady = Boolean(process.env.TELEMETRY_SINK_URL);
  const translationReady = Boolean(process.env.AZURE_TRANSLATOR_KEY);
  const directLineReady = Boolean(process.env.DIRECT_LINE_SECRET || process.env.COPILOT_STUDIO_DIRECT_LINE_SECRET);
  return {
    version: "6.0.0",
    environment: process.env.VERCEL_ENV || process.env.NODE_ENV || "development",
    integrations: {
      directLine: directLineReady ? "configured" : "missing",
      sourceGateway: sourceGatewayReady ? "configured" : "prototype",
      telemetry: telemetryReady ? "configured" : "prototype",
      translation: translationReady ? "configured" : "browser",
      powerAutomate: enabled(process.env.POWER_AUTOMATE_ENABLED) || Boolean(process.env.POWER_AUTOMATE_ACTION_WEBHOOK_URL || process.env.POWER_AUTOMATE_HR_IT_WEBHOOK_URL || process.env.POWER_AUTOMATE_LEAVE_WEBHOOK_URL || process.env.POWER_AUTOMATE_CAB_WEBHOOK_URL || process.env.POWER_AUTOMATE_FEEDBACK_WEBHOOK_URL) ? "configured" : "prototype",
    },
  } as const;
}
