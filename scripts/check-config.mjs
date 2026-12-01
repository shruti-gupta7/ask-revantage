const checks = [
  ["DIRECT_LINE_SECRET", true, "Copilot Studio Direct Line secret"],
  ["DIRECT_LINE_TRUSTED_ORIGINS", true, "allowed browser origins"],
  ["NEXT_PUBLIC_SITE_URL", true, "deployed HTTPS origin"],
  ["SOURCE_GATEWAY_URL", false, "permission-enforcing SharePoint/OneDrive gateway"],
  ["TELEMETRY_SINK_URL", false, "durable telemetry sink"],
  ["AZURE_TRANSLATOR_KEY", false, "production translation fallback"],
];
let missingRequired = 0;
for (const [name, required, label] of checks) {
  const configured = Boolean(process.env[name]);
  console.log(`${configured ? "READY" : required ? "MISSING" : "OPTIONAL"} ${name} — ${label}`);
  if (required && !configured) missingRequired += 1;
}
const site = process.env.NEXT_PUBLIC_SITE_URL || "";
if (site && !/^https:\/\//.test(site) && !/^http:\/\/localhost(?::\d+)?$/.test(site)) throw new Error("NEXT_PUBLIC_SITE_URL must be HTTPS outside localhost.");
if (missingRequired) {
  console.error(`${missingRequired} required production setting(s) are missing. Prototype code can still build, but live chat is not deployment-ready.`);
  process.exitCode = 2;
} else console.log("Required production configuration is present.");
