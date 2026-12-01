# Telemetry and admin insights

## Event design

The app emits sanitized events such as `directline.token`, `chat.question`, `chat.answer`, `feedback.submit`, `action.submit`, `translation.server`, and `source.search`.

Allowed fields are event name, category, outcome, duration, request ID, actor ID where approved, and bounded scalar properties such as language, character count, source count, transport, result count, and action type.

By default, telemetry excludes:

- question and answer text
- source document contents
- feedback comments
- action form values
- Direct Line tokens, webhook URLs, source-gateway tokens, and translation keys

## Storage modes

- No `TELEMETRY_SINK_URL`: events are held in a 1,000-event process-memory ring buffer. This powers the Admin diagnostics demonstration but is not durable or consistent across serverless instances.
- `TELEMETRY_SINK_URL` configured: the same sanitized events are also posted to the approved central collector using the optional `TELEMETRY_SINK_TOKEN`.

The Admin Dashboard reads a sanitized aggregate from `/api/admin/insights`. A production dashboard should query the durable store, enforce administrator authorization outside this Phase 3 scope, and apply retention and access controls.

## Suggested alerts

- Direct Line token failure rate
- chat answer failure/timeout rate
- source gateway latency and failures
- action workflow failures
- translation fallback failures
- blocked/rate-limited requests
- sudden volume changes
