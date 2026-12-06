# Ask Revantage — Phase 3

Ask Revantage is a responsive internal knowledge-assistant prototype built with Next.js and Microsoft Copilot Studio. Phase 3 preserves the complete working Phase 2 experience and adds production-readiness hooks for Teams, governed knowledge sources, centralized telemetry, multilingual operation, accessibility, diagnostics, abuse protection, and deployment operations.

> Knowledge PDFs, connector saves, and unconfigured action results are fictional demonstration data. Contact Directory team inboxes are listed in `components/contact-view.tsx`; confirm them before release. A simulated connector never claims that ingestion occurred.

## What remains working from Phase 2

- Centered **Hey Shruti! How can I help you today?** welcome experience with the full Ask Revantage logo, suggested prompts, large composer, and reduced-motion-aware reveal.
- Copilot Studio Direct Line connection with a server-only secret, short-lived user-bound token, explicit conversation start, proactive refresh, WebSocket delivery, watermark polling fallback, recovery, and a three-minute final-answer window.
- Readable shimmer/progress state, transport indicator, trivia, Enter to send, Shift+Enter for a new line, persistent input focus, browser voice input, and adjacent Copilot-style Mic/Send controls.
- Safe Markdown, grounded source parsing, clickable PDF cards, a shared Knowledge Library, and three bundled fictional policy PDFs.
- Free browser translation bridge for English, Hindi, French, German, Japanese, and Mandarin while Copilot Studio remains English-only.
- Accessibility preferences, read aloud, high contrast, text sizing, dyslexia-friendly typography, light/dark themes, and responsive navigation.
- Feedback modal and review/confirm flows for HR/IT tickets, leave, and cab requests, with server-only Power Automate webhook options and clearly labelled simulated fallbacks.
- Contact Directory (team inboxes at `/contact`), Admin connector forms, source icons, Open Graph metadata, favicon, and responsive Revantage design.

## Phase 3 additions

### Microsoft Teams readiness

- Native Copilot Studio → Teams and Microsoft 365 deployment runbook.
- Optional Teams personal-tab manifest template, approved existing favicon-derived icons, privacy/terms pages, and `npm run package:teams`.
- Teams-compatible CSP frame ancestors without weakening the rest of the header baseline.

### Permission-aware SharePoint and OneDrive source contract

- `POST /api/sources/search` calls an approved `SOURCE_GATEWAY_URL` when configured.
- The gateway contract requires effective permission checks, allowed-site/drive scope, DLP, labels, audit, and safe metadata-only results.
- With no gateway, the route returns an empty `prototype` result and the fictional local PDFs remain unchanged.
- Microsoft tenant authentication and Entra ID are intentionally **not implemented in Phase 3**.

### Central analytics and admin insights

- Sanitized server event schema and `/api/telemetry` ingestion endpoint.
- Optional central sink using `TELEMETRY_SINK_URL` and a non-durable 1,000-event process-memory fallback.
- Admin Dashboard operations panel showing runtime health, integration states, event counts, failure/block counts, and top event names.
- No question text, answer text, comments, form values, tokens, secrets, or document contents are collected by default.

### Multilingual hardening

- Browser translation remains the first, free, privacy-friendly path.
- Optional `/api/translate` server fallback can use an approved Azure Translator resource without exposing its key to the browser.
- Unsupported languages/providers produce a clear error and never pretend that an untranslated question was sent to the English-only agent.

### Accessibility and production hardening

- Skip link, main landmark target, visible focus, 44px targets, forced-colors support, improved audit copy, and a static accessibility guardrail script.
- Per-instance rate-limit hooks for Direct Line token creation, actions, feedback, telemetry, translation, source search, and admin insights.
- Request-size limits, no-store responses, safe timeouts, sanitized audit events, health diagnostics, CSP, HSTS, MIME-sniffing protection, referrer policy, and permissions policy.
- Configuration doctor, setup runbooks, live-vs-scaffold matrix, operations guide, and accessibility verification matrix.

## Root-ready Codespaces setup

Node.js 20.9 or later is required.

```bash
unzip -o ask-revantage-phase3-root-ready.zip -d .
npm install
cp .env.example .env.local
npm run verify
npm run check:config
npm run dev
```

Open `http://localhost:3000`.

## Environment variables

### Required for live Copilot chat

```env
DIRECT_LINE_SECRET=
DIRECT_LINE_TRUSTED_ORIGINS=http://localhost:3000,https://your-app.vercel.app
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

The token route accepts the legacy `COPILOT_STUDIO_DIRECT_LINE_SECRET`, but `DIRECT_LINE_SECRET` is preferred. Never prefix a secret with `NEXT_PUBLIC_`.

### Existing optional Power Automate integrations

```env
POWER_AUTOMATE_ACTION_WEBHOOK_URL=
POWER_AUTOMATE_HR_IT_WEBHOOK_URL=
POWER_AUTOMATE_LEAVE_WEBHOOK_URL=
POWER_AUTOMATE_CAB_WEBHOOK_URL=
POWER_AUTOMATE_FEEDBACK_WEBHOOK_URL=
POWER_AUTOMATE_WEBHOOK_AUTH_TOKEN=
```

### Phase 3 optional integrations

```env
# Approved permission-enforcing SharePoint/OneDrive gateway
SOURCE_GATEWAY_URL=
SOURCE_GATEWAY_TOKEN=

# Approved durable telemetry collector
TELEMETRY_SINK_URL=
TELEMETRY_SINK_TOKEN=

# Optional production translation fallback; browser translation stays free
AZURE_TRANSLATOR_KEY=
AZURE_TRANSLATOR_REGION=
AZURE_TRANSLATOR_ENDPOINT=https://api.cognitive.microsofttranslator.com

# Used only while generating the optional Teams personal-tab package
TEAMS_APP_ID=
```

See `docs/CONFIGURATION.md` for the complete reference. No Microsoft Entra ID configuration is part of Phase 3.

## Verification commands

```bash
npm run typecheck
npm run verify:static
npm run audit:a11y
npm run build
# Runs all four checks above:
npm run verify
```

`npm run check:config` validates the deployment environment without printing secret values. `npm run package:teams` validates the Teams app ID/origin and creates `dist/ask-revantage-teams-app.zip`.

## GitHub Codespaces → Vercel

```bash
git add -A
git commit -m "Implement Ask Revantage Phase 3 production readiness"
git push origin main
```

Add the required environment variables in Vercel and redeploy. Add optional integrations only after their endpoint, owner, authentication, data handling, and support model are approved.

## Live prototype vs integration-ready scaffolding

| Area | Live in this package | Integration-ready only |
| --- | --- | --- |
| Chat | Direct Line, WebSocket/polling, recovery, citations | Production agent/channel must be configured externally |
| Knowledge | Fictional local PDFs | SharePoint/OneDrive source gateway requires an approved external service |
| Analytics | Server-memory aggregates | Durable central sink/dashboard requires external setup |
| Languages | English and supported browser translation | Server provider requires approved credentials |
| Actions | Confirmed prototype results | Power Automate workflows require approved webhook endpoints |
| Teams | Manifest tooling and runbook | Native agent publish and tenant approval occur in Copilot Studio/Teams |
| Accessibility | UI fixes and static guardrails | Manual assistive-technology validation/sign-off remains required |
| Authentication | Not included | Deferred from Phase 3 by design |

Read `docs/LIVE_VS_SCAFFOLD.md` before describing any capability as production-live.

## Documentation map

- `docs/PHASE3_SETUP.md` — extraction, Codespaces, tests, GitHub, and Vercel
- `docs/CONFIGURATION.md` — environment-variable reference
- `docs/TEAMS_DEPLOYMENT.md` — native Copilot Studio agent and optional personal tab
- `docs/SOURCE_GATEWAY_CONTRACT.md` — permission-aware SharePoint/OneDrive boundary
- `docs/TELEMETRY.md` — event schema, storage modes, and alerts
- `docs/SECURITY_AND_OPERATIONS.md` — rate limiting, diagnostics, secrets, and production controls
- `docs/ACCESSIBILITY.md` — WCAG 2.2-oriented audit matrix and manual test plan
- `docs/LIVE_VS_SCAFFOLD.md` — honest capability boundary

## Architecture

```mermaid
flowchart LR
  U[Employee browser] --> V[Ask Revantage on Vercel]
  V --> D[Direct Line]
  D --> C[Copilot Studio agent]
  C --> K[Fictional demo knowledge]
  V --> T[Sanitized telemetry endpoint]
  T --> M[Memory fallback or approved central sink]
  V --> G[Approved source gateway]
  G --> S[Permission-checked SharePoint / OneDrive]
  V --> P[Power Automate hooks]
  B[Microsoft Teams] --> C
```

The native Teams path connects directly to the same published Copilot Studio agent. The optional personal tab embeds the Vercel UI.

## Brand and AI disclosure

The interface uses the approved Revantage navy, bronze, tan, light gray, and supporting blue palette. Georgia and Arial remain the documented web-safe fallbacks for Genath and Untitled Sans.

This hackathon prototype was developed with AI assistance. Human owners remain responsible for source permissions, policy accuracy, accessibility sign-off, security review, tenant approval, operational ownership, and production deployment.
