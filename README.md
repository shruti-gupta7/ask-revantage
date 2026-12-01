# Ask Revantage

Ask Revantage is a responsive internal knowledge-assistant demonstration built with Next.js and Microsoft Copilot Studio. The custom chat UI obtains a short-lived Direct Line conversation token from a server-only route, receives activities over WebSocket with an HTTP watermark-polling fallback, waits for a substantive final answer, and collects source metadata returned with grounded responses.

> All People Directory records, addresses, and source-configuration actions are fictional demonstration data. The source selector does not claim that ingestion occurred.

## Included in this root-ready package

- Bot identity is **Ask Revantage Bot** everywhere.
- Centered first-screen welcome state with the complete Ask Revantage logo, the greeting **Hey Shruti! How can I help you today?**, three suggested prompts, and a large composer. The full chat appears only after the first prompt is submitted, with a smooth reveal that respects reduced-motion settings.
- Large, responsive chat workspace that uses the available browser area at 100% zoom.
- Three suggested next-question prompts inside the chat window. They remain visible after each answer and adapt to cab, leave, or travel topics.
- A readable shimmer loader and policy trivia that rotates every four seconds while the answer is prepared. Intermediate Copilot progress activities update the loader without ending the answer early.
- Direct Line token generation followed by explicit conversation start, user/token/conversation pairing, proactive token refresh, WebSocket activity delivery, watermark polling fallback, stale-session recovery, and a three-minute final-answer window.
- Copilot-style microphone and send controls appear together in both composers, with the microphone immediately to the left of send. Enter submits and Shift+Enter adds a line.
- Browser speech recognition, persistent input focus, scalable text, high contrast, dyslexia-friendly typography, screen-reader status settings, read-aloud controls, and light/dark themes.
- English-only Copilot Studio bridge with optional browser-native translation for French, Hindi, German, Japanese and Mandarin. Questions are translated to English before sending; answers are translated back in the browser.
- Thumbs-up feedback and a thumbs-down modal that records a reason and optional comment.
- Integration-ready HR/IT ticket, leave application and cab booking flows. Every flow validates required fields and shows a review screen with an explicit confirmation button before submission.
- Server-only Power Automate webhook forwarding with per-action endpoints, a shared fallback endpoint, optional authorization header, timeouts, and a safe prototype result when no webhook is configured.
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

# Optional Power Automate workflows. Leave blank for the safe prototype fallback.
POWER_AUTOMATE_ACTION_WEBHOOK_URL=
POWER_AUTOMATE_HR_IT_WEBHOOK_URL=
POWER_AUTOMATE_LEAVE_WEBHOOK_URL=
POWER_AUTOMATE_CAB_WEBHOOK_URL=
POWER_AUTOMATE_FEEDBACK_WEBHOOK_URL=
POWER_AUTOMATE_WEBHOOK_AUTH_TOKEN=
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
- WebSocket is the primary activity path. The client also polls the documented activities URL with the exact watermark, uses faster polling after a socket closes, and requests a replacement stream URL once before continuing on HTTP.
- Informative, typing, streaming and progress-labelled activities can update the processing label but never become the final answer. Final text is accepted after an explicit completion signal or a quiet period following the last substantive message.
- Invalid legacy, expired, incomplete, unauthorized, or missing persisted sessions are cleared as a unit and restarted once; a new token is never attached to an old conversation ID.
- `DIRECT_LINE_TRUSTED_ORIGINS` can restrict token creation to named origins.
- Token responses are marked `no-store`.
- Source links use a valid Copilot-provided HTTP(S) URL when present. If Copilot returns only a filename, Chat and Knowledge Library can resolve only the known fictional filenames in the explicit local allowlist. Unknown filenames never become guessed links.
- Markdown HTML is skipped, external images are not loaded, and links are restricted to HTTP, HTTPS, `mailto:`, or same-page anchors as appropriate.
- Admin source selections and non-sensitive form fields are a clearly labelled browser-only hackathon simulation unless a real API is connected. Connector forms never request secrets; production credentials belong in approved server-side services.
- Action forms require server-side field validation and `confirmed: true`. Power Automate URLs and optional authorization tokens remain server-side. When no webhook is configured, no external request is made.

## Verification

```bash
npm run typecheck
npm run verify:static
npm run build
```

`verify:static` checks the corrected bot name, email actions, required local source icons, and the PostCSS dependency. A production deployment must still be tested with the published Copilot Studio agent and the actual Vercel origin.

## AI-assisted development disclosure

This hackathon prototype was developed with AI assistance. Human reviewers remain responsible for code review, environment configuration, source permissions, production security, policy accuracy, and deployment approval.


## Copilot Studio and Direct Line configuration

1. Publish the Copilot Studio agent before testing the custom UI.
2. Add or enable the **Mobile app** / Direct Line channel for the agent and copy one Direct Line secret.
3. Store that secret only as `DIRECT_LINE_SECRET` in `.env.local` and in Vercel Project Settings → Environment Variables. Never prefix it with `NEXT_PUBLIC_`.
4. Set `DIRECT_LINE_TRUSTED_ORIGINS` to the exact localhost and Vercel origins that may request browser tokens.
5. Redeploy after changing a Vercel secret. Start a new conversation in the app so the browser does not reuse an old session.
6. Keep the agent response language as English. The app performs optional input/output translation in a supported browser; there is no Copilot Studio language-setting dependency.
7. The agent may emit informative or progress messages. The client displays those in the loader and waits for an explicit completion signal or a substantive-message quiet period before closing the response.

## Power Automate configuration

Create up to four cloud flows using **When an HTTP request is received**:

- HR / IT ticket flow
- Leave application flow
- Cab booking flow
- Feedback flow

Use the generated HTTP POST URL as the corresponding server environment variable. `POWER_AUTOMATE_ACTION_WEBHOOK_URL` can be used as a single shared router flow instead of three action-specific flows. Action-specific variables take precedence.

The action payload contains:

```json
{
  "source": "Ask Revantage",
  "version": "5.0.0",
  "actionType": "ticket | leave | cab",
  "reference": "TKT-… | LEV-… | CAB-…",
  "confirmedAt": "ISO-8601 timestamp",
  "requester": { "displayName": "Shruti Gupta" },
  "data": { "validated form fields": "…" }
}
```

The feedback payload contains `source`, `reference`, `submittedAt`, `messageId`, `rating`, `reason`, and optional `comment`. Configure the flow to return HTTP 2xx. It may return `{ "reference": "your-system-id" }`; otherwise the app keeps its generated reference.

If your endpoint validates a bearer token, set `POWER_AUTOMATE_WEBHOOK_AUTH_TOKEN`. For production, prefer a managed API or Azure API Management in front of the flow, rotate credentials, use Entra ID where supported, verify the authenticated employee on the server, add audit logging and DLP controls, and do not treat the prototype display name as identity proof.

When no webhook is configured, the server intentionally makes no external request and returns a clearly labelled simulated reference. This keeps the prototype safe while preserving the full review-and-confirm experience.

## Browser translation notes

The built-in Translator API is experimental and browser-dependent. English always works. For another language, use a browser version that exposes `window.Translator` (or the earlier `window.ai.translator` shape) and enable the browser's on-device translation feature if required. The app does not send text to a third-party translation service and does not require an API key. If translation is unavailable, the app does not silently claim that the English-only agent received a translated question.
