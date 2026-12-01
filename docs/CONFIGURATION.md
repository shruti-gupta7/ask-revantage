# Configuration reference

## Required for live chat

| Variable | Secret | Purpose |
| --- | --- | --- |
| `DIRECT_LINE_SECRET` | Yes | Server-only Direct Line channel secret |
| `DIRECT_LINE_TRUSTED_ORIGINS` | No | Comma-separated exact origins allowed to create conversations |
| `NEXT_PUBLIC_SITE_URL` | No | Canonical localhost or deployed HTTPS origin |

## Optional production integrations

| Variable | Secret | Purpose |
| --- | --- | --- |
| `SOURCE_GATEWAY_URL` | No | Approved permission-enforcing SharePoint/OneDrive gateway |
| `SOURCE_GATEWAY_TOKEN` | Yes | Service credential for that gateway, if required |
| `TELEMETRY_SINK_URL` | No | Durable event collector endpoint |
| `TELEMETRY_SINK_TOKEN` | Yes | Collector credential |
| `AZURE_TRANSLATOR_KEY` | Yes | Optional production translation fallback |
| `AZURE_TRANSLATOR_REGION` | No | Translator resource region, when required |
| `AZURE_TRANSLATOR_ENDPOINT` | No | Optional approved endpoint override |
| `POWER_AUTOMATE_*_WEBHOOK_URL` | Yes | Existing Phase 2 action/feedback workflow endpoints |
| `POWER_AUTOMATE_WEBHOOK_AUTH_TOKEN` | Yes | Existing Phase 2 webhook bearer token |
| `TEAMS_APP_ID` | No | GUID used only by `npm run package:teams` |

No Microsoft Entra ID or application-authentication variables are part of Phase 3.

Use `.env.local` in Codespaces and Vercel encrypted environment variables. Never commit `.env.local`, generated secrets, webhook URLs, tokens, or tenant credentials.

Run `npm run check:config` with the intended deployment environment loaded. It reports only whether each setting exists and never prints values.
