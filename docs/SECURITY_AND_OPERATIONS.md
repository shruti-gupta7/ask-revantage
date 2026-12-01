# Security, abuse protection, audit, and operations

## What Phase 3 implements

- Per-instance fixed-window rate-limit hooks for Direct Line token creation, actions, feedback, telemetry, translation, source search, and admin insights.
- Request-size limits on mutation endpoints.
- Origin allowlisting for Direct Line token creation.
- Server-only connector, workflow, telemetry, and translation secrets.
- Sanitized event logging that excludes question text, answer text, feedback comments, action form values, and document contents by default.
- `/api/health` diagnostics that reveal only configuration state, version, environment, and timestamp—not secret values.
- Content Security Policy, HSTS, MIME-sniffing protection, referrer policy, permissions policy, and Teams-compatible frame ancestors.
- Explicit confirmation before consequential action submissions.

## Production controls still required

The in-memory limiter is a safe prototype hook, not a globally consistent serverless control. Configure Vercel WAF rate limiting or an approved distributed gateway before broad rollout. Add bot/abuse rules, egress restrictions, managed secret rotation, security monitoring, retention, DLP, incident response, penetration testing, and dependency scanning.

Set `TELEMETRY_SINK_URL` to an approved durable event collector. The collector must authenticate requests, validate the same schema, enforce retention, restrict access, and power dashboards/alerts. The app's server-memory fallback is intentionally non-durable.

SharePoint and OneDrive discovery uses `SOURCE_GATEWAY_URL`. The gateway—not this app—must authenticate to Microsoft Graph, enforce allowed sites/drives and the calling user's access, filter sensitivity/retention labels, audit every source request, and return only safe document metadata. No Microsoft tenant authentication is implemented in this phase.
