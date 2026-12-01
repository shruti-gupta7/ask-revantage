import { readFile } from "node:fs/promises";

const [shell, chat, settings, css] = await Promise.all([
  readFile("components/app-shell.tsx", "utf8"),
  readFile("components/chat-view.tsx", "utf8"),
  readFile("components/settings-view.tsx", "utf8"),
  readFile("app/globals.css", "utf8"),
]);
const checks = [
  [shell.includes('href="#main-content"') && shell.includes('id="main-content"'), "Skip link and main target"],
  [shell.includes('aria-label="Primary navigation"'), "Named primary navigation"],
  [chat.includes('aria-live="polite"') && chat.includes('role="status"'), "Live status announcements"],
  [chat.includes("prefers-reduced-motion"), "Reduced-motion handling"],
  [settings.includes('role="switch"') && settings.includes("aria-checked"), "Accessible settings switches"],
  [css.includes(":focus-visible") && css.includes("min-height: 44px"), "Visible focus and target sizing"],
  [css.includes("forced-colors: active"), "Forced-colors support"],
];
const failed = checks.filter(([ok]) => !ok);
for (const [ok, label] of checks) console.log(`${ok ? "PASS" : "FAIL"} ${label}`);
if (failed.length) throw new Error(`${failed.length} accessibility static checks failed.`);
console.log("Accessibility static audit passed. Manual assistive-technology testing is still required.");
