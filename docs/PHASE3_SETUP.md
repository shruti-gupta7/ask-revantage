# Phase 3 setup: Codespaces → GitHub → Vercel

## 1. Extract at repository root

The ZIP is root-ready: `package.json`, `app/`, `components/`, `lib/`, `public/`, `teams/`, and `docs/` are at the archive root.

```bash
unzip -o ask-revantage-phase3-root-ready.zip -d .
npm install
npm run verify
```

## 2. Configure local development

```bash
cp .env.example .env.local
```

Set the three required chat variables. Leave optional production integrations blank to use clearly marked prototype fallbacks.

```bash
npm run check:config
npm run dev
```

## 3. Test

- Ask an English policy question and open its PDF source.
- Test WebSocket and polling fallback behavior.
- Select a non-English language and test browser translation; verify the clear fallback when unavailable.
- Submit thumbs-up/down feedback.
- Review and confirm ticket, leave, and cab actions; confirm simulated labels when no webhook exists.
- Open Admin Dashboard and confirm health, telemetry mode, and source-gateway status.
- Complete the accessibility checklist in `docs/ACCESSIBILITY.md`.
- Optionally package the Teams personal tab using `docs/TEAMS_DEPLOYMENT.md`.

## 4. Commit and deploy

```bash
git add -A
git commit -m "Implement Ask Revantage Phase 3 production readiness"
git push origin main
```

Add the same required variables in Vercel. Add optional variables only after the relevant integration owner approves the endpoint and secret. Redeploy after changes.

## 5. Verify production

Open `/api/health`, confirm only configuration states are shown, run the smoke tests above, inspect Vercel logs, and validate that rate-limited/error responses are actionable. Do not mark source gateway, central telemetry, server translation, Power Automate, or Teams tenant distribution as live until their external setup is complete.
