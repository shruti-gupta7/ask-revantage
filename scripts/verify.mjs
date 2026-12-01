import { access, readFile } from "node:fs/promises";

const required = [
  "postcss.config.mjs",
  "public/assets/source-icons/sharepoint.svg",
  "public/assets/source-icons/onedrive.svg",
  "public/assets/source-icons/word.svg",
  "public/assets/source-icons/excel.svg",
  "public/assets/source-icons/powerpoint.svg",
  "public/assets/source-icons/pdf.svg",
  "public/assets/source-icons/website.svg",
  "public/assets/source-icons/copilot-studio.svg",
  "public/assets/shruti-gupta-avatar.jpg",
  "public/assets/ask-revantage-wordmark-full.png",
  "public/assets/people/maya-patel-avatar.jpg",
  "public/assets/people/oliver-chen-avatar.jpg",
  "public/assets/people/sofia-ramirez-avatar.jpg",
  "public/assets/people/noah-williams-avatar.jpg",
  "public/assets/people/ava-thompson-avatar.jpg",
  "public/assets/people/liam-foster-avatar.jpg",
  "public/assets/people/ethan-brooks-avatar.jpg",
  "public/knowledge/Revantage_Cab_and_Office_Transport_Policy.pdf",
  "public/knowledge/Revantage_Leave_and_Time_Off_Policy.pdf",
  "public/knowledge/Revantage_Travel_and_Expense_Policy.pdf",
  "components/action-modal.tsx",
  "components/feedback-modal.tsx",
  "components/settings-view.tsx",
  "lib/browser-translation.ts",
  "lib/preferences.ts",
  "app/api/actions/submit/route.ts",
  "app/api/feedback/route.ts",
  "app/(workspace)/settings/page.tsx",
  "app/api/health/route.ts",
  "app/api/telemetry/route.ts",
  "app/api/admin/insights/route.ts",
  "app/api/sources/search/route.ts",
  "app/api/translate/route.ts",
  "app/error.tsx",
  "app/global-error.tsx",
  "app/not-found.tsx",
  "app/loading.tsx",
  "lib/rate-limit.ts",
  "lib/telemetry.ts",
  "lib/graph.ts",
  "lib/server-translation.ts",
  "scripts/a11y-static.mjs",
  "scripts/check-config.mjs",
  "scripts/package-teams.mjs",
  "teams/manifest.template.json",
  "teams/icon-color.png",
  "teams/icon-outline.png",
  "docs/PHASE3_SETUP.md",
  "docs/CONFIGURATION.md",
  "docs/TEAMS_DEPLOYMENT.md",
  "docs/SOURCE_GATEWAY_CONTRACT.md",
  "docs/TELEMETRY.md",
  "docs/ACCESSIBILITY.md",
  "docs/SECURITY_AND_OPERATIONS.md",
  "docs/LIVE_VS_SCAFFOLD.md",
];
await Promise.all(required.map((path) => access(path)));

const obsolete = [
  "app/api/requests",
  "components/workspace-shell.tsx",
  "context/chat-context.tsx",
  "lib/direct-line-client.ts",
  "lib/direct-line-classifier.js",
  "lib/direct-line-classifier.d.ts",
  "lib/store.ts",
  "public/assets/ethan-brooks-avatar.png",
];
await Promise.all(obsolete.map(async (path) => {
  try {
    await access(path);
    throw new Error(`Obsolete source remains: ${path}`);
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("Obsolete source remains:")) throw error;
  }
}));

const pkg = JSON.parse(await readFile("package.json", "utf8"));
if (pkg.devDependencies?.["@tailwindcss/postcss"] || pkg.devDependencies?.tailwindcss) throw new Error("Unused Tailwind build dependency remains");
const [chat, people, admin, directline, tokenRoute, types, sharepoint, markdown, parser, knowledge, sourceLinks, shell, actionModal, feedbackModal, settings, actionRoute, feedbackRoute, envExample] = await Promise.all([
  readFile("components/chat-view.tsx", "utf8"),
  readFile("components/people-view.tsx", "utf8"),
  readFile("components/admin-view.tsx", "utf8"),
  readFile("lib/directline.ts", "utf8"),
  readFile("app/api/directline/token/route.ts", "utf8"),
  readFile("lib/types.ts", "utf8"),
  readFile("public/assets/source-icons/sharepoint.svg", "utf8"),
  readFile("components/markdown-message.tsx", "utf8"),
  readFile("lib/source-parser.ts", "utf8"),
  readFile("components/knowledge-view.tsx", "utf8"),
  readFile("lib/source-links.ts", "utf8"),
  readFile("components/app-shell.tsx", "utf8"),
  readFile("components/action-modal.tsx", "utf8"),
  readFile("components/feedback-modal.tsx", "utf8"),
  readFile("components/settings-view.tsx", "utf8"),
  readFile("app/api/actions/submit/route.ts", "utf8"),
  readFile("app/api/feedback/route.ts", "utf8"),
  readFile(".env.example", "utf8"),
]);
const all = [chat, people, admin];
const legacyBotName = ["Ask", "Revant", "Bot"].join(" ");
if (all.some((text) => text.includes(legacyBotName))) throw new Error("Legacy bot name remains");
if (!chat.includes("Ask Revantage Bot")) throw new Error("Correct bot name is missing");
if (!chat.includes("Suggested next questions") || chat.includes("messages.length <= 1")) throw new Error("Persistent suggested questions are incomplete");
if (!chat.includes("Hey Shruti!") || !chat.includes("How can I help you today?") || !chat.includes("welcome-logo")) throw new Error("Centered first-screen welcome state is incomplete");
if (!chat.includes("hasStarted") || !chat.includes("chat-reveal")) throw new Error("First-prompt chat reveal is incomplete");
if (!people.includes("/assets/people/ethan-brooks-avatar.jpg")) throw new Error("Ethan Brooks photo avatar is missing");
if (!people.includes("mailto:")) throw new Error("People Directory email actions are missing");
if (!tokenRoute.includes("/tokens/generate") || !tokenRoute.includes("/conversations")) throw new Error("Direct Line generate/start lifecycle is incomplete");
if (!directline.includes("/tokens/refresh") || !directline.includes("ResourceNotFound")) throw new Error("Direct Line refresh/recovery logic is incomplete");
if (!directline.includes("new WebSocket") || !directline.includes("FINAL_QUIET_MS") || !directline.includes("pollingInterval")) throw new Error("Direct Line WebSocket/polling fallback is incomplete");
if (!chat.includes("shimmer-text") || !chat.includes("mic-button") || !chat.includes("composer-actions")) throw new Error("Corrected loader or Copilot-style composer is incomplete");
if (!chat.includes("FeedbackModal") || !feedbackModal.includes("Optional comment") || !feedbackRoute.includes("POWER_AUTOMATE_FEEDBACK_WEBHOOK_URL")) throw new Error("Feedback flow is incomplete");
if (!chat.includes("ActionModal") || !["ticket", "leave", "cab", "confirmed: true"].every((value) => actionModal.includes(value))) throw new Error("Employee action confirmation flows are incomplete");
if (!actionRoute.includes("POWER_AUTOMATE_HR_IT_WEBHOOK_URL") || !actionRoute.includes("simulated: true") || !actionRoute.includes("confirmed !== true")) throw new Error("Safe Power Automate action bridge is incomplete");
if (!settings.includes("Text size") || !settings.includes("translationAvailable") || !chat.includes("translateText")) throw new Error("Accessibility settings or browser translation is incomplete");
if (!envExample.includes("POWER_AUTOMATE_CAB_WEBHOOK_URL") || !envExample.includes("POWER_AUTOMATE_WEBHOOK_AUTH_TOKEN")) throw new Error("Power Automate environment documentation is incomplete");
if (!chat.includes("clearPersistedSession") || !chat.includes("isRecoverableDirectLineError")) throw new Error("Persisted-session recovery is missing");
if (!types.includes("userId: string") || !directline.includes("from: { id: session.userId")) throw new Error("Direct Line user/token pairing is missing");
if (!admin.includes("connector-form") || !admin.includes("Save prototype configuration")) throw new Error("Connector forms are missing");
if (!sharepoint.includes("Microsoft SharePoint") || !sharepoint.includes(">S</text>")) throw new Error("Recognizable SharePoint asset is missing");
if (!pkg.dependencies?.["react-markdown"] || !pkg.dependencies?.["remark-gfm"]) throw new Error("Markdown dependencies are missing");
if (!markdown.includes("skipHtml") || !markdown.includes("safeMarkdownUrl") || !markdown.includes("remarkGfm")) throw new Error("Safe GitHub-Flavored Markdown rendering is incomplete");
if (!["entities", "attachments", "channelData", "@id", "sameAs"].every((value) => parser.includes(value))) throw new Error("Citation URL parsing coverage is incomplete");
if (!chat.includes("source-main-link") || !chat.includes("noopener noreferrer") || !chat.includes("Open</a>")) throw new Error("Clickable chat source cards are incomplete");
if (!knowledge.includes("document-main-link") || !knowledge.includes("without a document URL") || !knowledge.includes("Open</a>")) throw new Error("Knowledge Library source availability handling is incomplete");
if (!sourceLinks.includes("new URL") || !sourceLinks.includes("downloadUrl")) throw new Error("Source URL validation is incomplete");
if (!["Revantage_Cab_and_Office_Transport_Policy.pdf", "Revantage_Leave_and_Time_Off_Policy.pdf", "Revantage_Travel_and_Expense_Policy.pdf", "localKnowledgeUrl"].every((value) => sourceLinks.includes(value))) throw new Error("Bundled knowledge citation mapping is incomplete");
if (!shell.includes("ask-revantage-wordmark-full.png")) throw new Error("Complete navbar logo is not configured");
if (pkg.version !== "6.0.0" || !pkg.scripts?.["package:teams"] || !pkg.scripts?.["audit:a11y"]) throw new Error("Phase 3 package metadata is incomplete");
const [healthRoute, telemetryRoute, insightsRoute, sourceRoute, translationRoute, rateLimit, telemetry, graph, browserTranslation, nextConfig, teamsManifest, readme] = await Promise.all([
  readFile("app/api/health/route.ts", "utf8"),
  readFile("app/api/telemetry/route.ts", "utf8"),
  readFile("app/api/admin/insights/route.ts", "utf8"),
  readFile("app/api/sources/search/route.ts", "utf8"),
  readFile("app/api/translate/route.ts", "utf8"),
  readFile("lib/rate-limit.ts", "utf8"),
  readFile("lib/telemetry.ts", "utf8"),
  readFile("lib/graph.ts", "utf8"),
  readFile("lib/browser-translation.ts", "utf8"),
  readFile("next.config.mjs", "utf8"),
  readFile("teams/manifest.template.json", "utf8"),
  readFile("README.md", "utf8"),
]);
if (!healthRoute.includes("safeRuntimeStatus") || !telemetryRoute.includes("recordEvent") || !insightsRoute.includes("telemetryInsights")) throw new Error("Health or centralized analytics scaffolding is incomplete");
if (!rateLimit.includes("enforceRateLimit") || !tokenRoute.includes("directline-token") || !actionRoute.includes("employee-actions")) throw new Error("Rate-limit hooks are incomplete");
if (!telemetry.includes("TELEMETRY_SINK_URL") || !admin.includes("Operations &amp; diagnostics")) throw new Error("Admin telemetry insights are incomplete");
if (!graph.includes("SOURCE_GATEWAY_URL") || !graph.includes("requirePermissionCheck") || !sourceRoute.includes("searchSourceGateway")) throw new Error("Permission-aware source gateway contract is incomplete");
if (!browserTranslation.includes("translateWithServer") || !translationRoute.includes("translateOnServer")) throw new Error("Production multilingual fallback is incomplete");
if (!nextConfig.includes("Content-Security-Policy") || !nextConfig.includes("teams.microsoft.com") || !nextConfig.includes("Strict-Transport-Security")) throw new Error("Security headers or Teams frame readiness are incomplete");
if (!teamsManifest.includes("${TEAMS_APP_ID}") || !teamsManifest.includes("staticTabs")) throw new Error("Teams manifest template is incomplete");
if (!shell.includes("skip-link") || !readme.includes("not implemented in Phase 3")) throw new Error("Accessibility or scope documentation is incomplete");
const productionCode = [healthRoute, telemetryRoute, insightsRoute, sourceRoute, translationRoute, rateLimit, telemetry, graph, browserTranslation, nextConfig].join("\n");
if (/ENTRA_|microsoft-entra|verifyEntra/i.test(productionCode)) throw new Error("Entra ID implementation is out of Phase 3 scope");
console.log("Static verification passed.");
