# Microsoft Teams deployment readiness

## Native Copilot Studio agent (recommended)

1. In Copilot Studio, open the same Ask Revantage agent used by the web app.
2. Publish the current agent version.
3. Open **Channels** → **Teams and Microsoft 365 Copilot**.
4. Configure the approved name, descriptions, existing Ask Revantage icon, and suggested prompts.
5. Install for yourself, then run a pilot with representative employees.
6. Test policy questions, source behavior, follow-ups, action tools, failure states, stale conversations, data loss prevention, and inactivity handling.
7. Submit the agent for tenant/organization approval after the pilot and security review.
8. Record the owning team, support path, change process, rollback path, and review cadence.

The native channel talks directly to Copilot Studio. Vercel and the custom Direct Line client are not in the Teams agent message path.

## Optional personal web tab

The root contains `teams/manifest.template.json`, valid 192×192 and 32×32 PNG icons, privacy/terms routes, and `npm run package:teams`.

```bash
TEAMS_APP_ID="your-guid" \
NEXT_PUBLIC_SITE_URL="https://your-app.vercel.app" \
npm run package:teams
```

Upload `dist/ask-revantage-teams-app.zip` to Teams Developer Portal. Validate the manifest, install in a pilot tenant, and confirm the Vercel CSP permits Teams framing. The personal tab preserves the web UI; it does not replace the native agent.

## Release checklist

- Production Copilot version published and smoke-tested
- Approved icon, descriptions, privacy notice, terms, and support owner
- Tenant DLP and agent sharing rules reviewed
- Knowledge and action permissions tested with least-privileged pilot users
- Monitoring and incident routing configured
- Organizational app approval completed
