# Ask Revantage

Ask Revantage is a responsive internal knowledge-assistant demonstration built with Next.js and Microsoft Copilot Studio. The custom chat UI obtains a short-lived Direct Line conversation token from a server-only route, waits for a substantive final answer, and collects source metadata returned with grounded responses.

> All People Directory records, addresses, and source-configuration actions are fictional demonstration data. The source selector does not claim that ingestion occurred.

## Included in this root-ready package

- Bot identity is **Ask Revantage Bot** everywhere.
- Centered first-screen welcome state with the complete Ask Revantage logo, the greeting **Hey Shruti! How can I help you today?**, three suggested prompts, and a large composer. The full chat appears only after the first prompt is submitted, with a smooth reveal that respects reduced-motion settings.
- Large, responsive chat workspace that uses the available browser area at 100% zoom.
- Three suggested next-question prompts inside the chat window. They remain visible after each answer and adapt to cab, leave, or travel topics.
- Visible loader and policy trivia that rotates every four seconds while the answer is prepared.
- Direct Line token generation followed by explicit conversation start, user/token/conversation pairing, proactive token refresh, watermark polling, stale-session recovery, and a three-minute final-answer window.
- Secure GitHub-Flavored Markdown rendering for Copilot responses, including headings, emphasis, lists, tables, paragraphs, code, blockquotes, and safe links. Raw HTML is skipped and unsafe URL schemes are rejected.
- Citation parsing across Direct Line activity entities, attachments, channel data, markdown links, and nested schema.org citation/appearance records. Copilot-returned HTTP(S) document URLs are preserved rather than reconstructed from filenames.
- Clickable source-document cards with explicit **Open** actions. PDF sources use a recognizable PDF icon and open in a new tab. Real Copilot URLs take priority. Known fictional demo filenames use an explicit allowlist that resolves to the matching PDF under `public/knowledge/`.
- Knowledge Library populated from the same shared resolver used by Chat. The three bundled cab, leave, and travel PDFs can open and download even when Copilot Studio returns only their known filenames. Unknown filename-only citations remain unavailable and never receive fabricated links.
- Admin Dashboard with recognizable local SVG assets and responsive connector-specific setup forms for Copilot Studio, SharePoint, OneDrive, Word, Excel, PowerPoint, PDF/file upload, and Website.
- People Directory email actions use `mailto:` and never open Teams.
- Distinct local JPG/PNG profile assets for every People Directory profile.
- Photo-style AI-generated directory avatar for the fictional Ethan Brooks profile, stored as a local JPG.
- Complete Ask Revantage wordmark in the responsive navigation without desktop or mobile cropping.
- Light and dark themes, responsive navigation, reduced-motion support, keyboard focus states, Open Graph metadata, favicon, and link-preview image.
- Canonical route-group structure with cleanup for obsolete duplicate routes and superseded legacy modules.
- Patched Next.js 16.4.5 and a minimal PostCSS configuration for the authored CSS, with no unused Tailwind plugin dependency.

## Local and Codespaces setup

Node.js 20.9 or later is required.

```bash
npm install
npm run verify
npm run dev
```

Open `http://localhost:3000`.

### Environment variables

Create `.env.local` for local development. In Vercel, add the same sensitive value as an encrypted Secret.

```text
DIRECT_LINE_SECRET=<Copilot Studio Direct Line web-channel secret>
DIRECT_LINE_TRUSTED_ORIGINS=http://localhost:3000,https://your-app.vercel.app
NEXT_PUBLIC_SITE_URL=https://your-app.vercel.app
```

The token route also accepts the legacy `COPILOT_STUDIO_DIRECT_LINE_SECRET` variable name, but `DIRECT_LINE_SECRET` is the preferred name.

Optional future integrations:

```text
DATA_SOURCE_API_URL=
DATA_SOURCE_STORE=
PEOPLE_DIRECTORY_API_URL=
PEOPLE_DIRECTORY_API_TOKEN=
```

## GitHub Codespaces to Vercel

1. Upload or extract this ZIP at the repository root.
2. Run:

   ```bash
   npm install
   npm run verify
   ```

3. Commit all changes, including removals of obsolete routes and modules:

   ```bash
   git add -A
   git commit -m "Complete Ask Revantage UI and build fixes"
   git push origin main
   ```

4. Confirm the Vercel project has `DIRECT_LINE_SECRET`, `DIRECT_LINE_TRUSTED_ORIGINS`, and `NEXT_PUBLIC_SITE_URL` for the environments you use.
5. Redeploy after changing environment variables.

The previous PostCSS failure is removed at its source. The interface uses authored CSS, so `postcss.config.mjs` now has no Tailwind plugin and `package.json` no longer installs unused Tailwind dependencies.

The pre-typecheck and prebuild cleanup also removes files left behind by older ZIP releases. Those legacy files imported `SupportRequest`, `KnowledgeSource`, `AdminIcon`, and `ChatIcon`, included an untyped CommonJS classifier, and included `context/chat-context.tsx`, which imported the superseded `lib/direct-line-client` module. The current chat uses `components/chat-view.tsx` with `lib/directline.ts`, so deleting the stale files is safer than restoring incompatible compatibility modules.

## Current hackathon architecture

```mermaid
flowchart LR
  U[Hackathon user] -->|Browser| V[Ask Revantage on Vercel]
  V -->|POST /api/directline/token| T[Server token route]
  T -->|Secret on server only| D[Direct Line]
  D --> C[Copilot Studio agent]
  C --> K[Uploaded demo knowledge files]
  C -->|Answer and source metadata| D
  D --> V
  V -->|Answer, Open, Download| U
```

## Production architecture

```mermaid
flowchart LR
  U[Authenticated employee] --> E[Microsoft Entra ID]
  E --> W[Revantage web application]
  W --> A[API / agent orchestration layer]
  A --> C[Copilot Studio or Microsoft 365 Agents SDK]
  C --> S[Permission-aware SharePoint and OneDrive]
  A --> P[People directory API]
  A --> O[Observability, audit and safety controls]
  C --> A --> W --> U
```

Production work should add enterprise authentication, delegated authorization, tenant permission checks, centralized source governance, telemetry, rate limits, content-safety controls, retention rules, accessibility testing, security review, and named service ownership.

## Tools and responsibilities

| Tool | Current use |
| --- | --- |
| Next.js | App Router, metadata, server-side token route, Vercel deployment |
| React | Stateful chat, theme, navigation and responsive views |
| react-markdown + remark-gfm | Safe rendering for Copilot Markdown, including tables and lists |
| Microsoft Copilot Studio | Agent orchestration and grounded knowledge responses |
| Direct Line | Short-lived browser conversation token and activities |
| Local SVG/PNG/JPG assets | Product logos, Open Graph image, favicon and avatars |
| Local fictional PDFs | Allowlisted citation fallbacks for the cab, leave, and travel demo sources |
| PostCSS | Minimal build configuration for the app’s authored CSS |
| GitHub Codespaces | Browser-based install, validation, commit and push workflow |
| Vercel | Hosting, environment variables and automatic deployment |

## Security model

- The Direct Line secret is read only in `app/api/directline/token/route.ts`.
- The server generates a user-bound token and immediately starts that exact reserved conversation before returning the paired conversation ID, short-lived token, and normalized Direct Line user ID to the browser.
- The browser refreshes the same conversation token before expiry. A refreshed token is rejected if its conversation ID does not match.
- HTTP activity polling uses the documented conversation activities URL and replays the exact watermark. It does not reuse expired WebSocket stream URLs.
- Invalid legacy, expired, incomplete, unauthorized, or missing persisted sessions are cleared as a unit and restarted once; a new token is never attached to an old conversation ID.
- `DIRECT_LINE_TRUSTED_ORIGINS` can restrict token creation to named origins.
- Token responses are marked `no-store`.
- Source links use a valid Copilot-provided HTTP(S) URL when present. If Copilot returns only a filename, Chat and Knowledge Library can resolve only the known fictional filenames in the explicit local allowlist. Unknown filenames never become guessed links.
- Markdown HTML is skipped, external images are not loaded, and links are restricted to HTTP, HTTPS, `mailto:`, or same-page anchors as appropriate.
- Admin source selections and non-sensitive form fields are a clearly labelled browser-only hackathon simulation unless a real API is connected. Connector forms never request secrets; production credentials belong in approved server-side services.

## Verification

```bash
npm run typecheck
npm run verify:static
npm run build
```

`verify:static` checks the corrected bot name, email actions, required local source icons, and the PostCSS dependency. A production deployment must still be tested with the published Copilot Studio agent and the actual Vercel origin.

## AI-assisted development disclosure

This hackathon prototype was developed with AI assistance. Human reviewers remain responsible for code review, environment configuration, source permissions, production security, policy accuracy, and deployment approval.

## Phase 1 enhancement architecture

This build adds a browser-side accessibility and interaction layer without changing the server-side Direct Line secret model:

- Claude-style shimmer processing state with an `aria-live` announcement.
- Browser speech input using the Web Speech API when available, plus configurable hold-to-talk hotkey.
- Read-aloud using `speechSynthesis`, text scaling, high contrast, reduced-motion awareness, and dyslexia-friendly font option.
- Language preferences for English, Hindi, French, German, Japanese and Mandarin; the same choice informs speech recognition and the browser locale sent with chat activities.
- Thumbs up/down feedback. A negative response opens a fictional HR support email in this prototype; production should send the event to a governed Power Automate/Dataverse ticket flow.
- Quick action pills for leave and cab workflows. The UI is ready; production execution should be implemented as Copilot Studio agent flows/Power Automate tools with confirmation steps and authenticated connectors.
- Admin Insights uses the current browser's conversation and feedback data to demonstrate top questions, unanswered questions and negative feedback. Production should aggregate governed telemetry in Dataverse/Application Insights/Power BI rather than local browser data.

### Streaming / lower perceived latency

The current custom app already uses Direct Line. Microsoft Direct Line supports WebSocket activity delivery as well as HTTP polling. For the next performance phase, switch the client from periodic `GET /activities` polling to the `streamUrl` returned when the Direct Line conversation starts. Connect one WebSocket per conversation, update the watermark for every activity set, render incoming message activities as they arrive, and fall back to HTTP polling after a WebSocket disconnect. This does **not** require a separate "streaming" switch in Copilot Studio. It improves delivery latency of agent activities; whether a single generative answer arrives token-by-token depends on the Copilot Studio/channel behavior rather than a setting in this UI.

### Microsoft Teams deployment

The same published Copilot Studio agent can be added as a native Microsoft Teams / Microsoft 365 channel. Keep the web app and Teams as two clients of the same agent. Publish the agent, add the **Teams and Microsoft 365 Copilot** channel, configure the Ask Revantage icon/name/descriptions, install it for test users, then submit it for tenant admin approval if it should appear for the organization. Before production, replace demo knowledge with permission-aware sources and enable the organization's required Microsoft authentication/governance model.

### Action flows

Use Copilot Studio agent flows/Power Automate as tools for deterministic actions such as **Apply for leave**, **Book a cab**, and **Create an HR/IT ticket**. A production flow should collect required parameters, show a confirmation step for consequential actions, write to the system of record only after confirmation, return a reference/status to the agent, and log failures for support.
