# Ask Revantage Phase 3 verification

Verification date: 1 December 2026

## Passed in this container

- Phase 3 static project verification: passed
- Accessibility static guardrails: 7/7 passed
- TypeScript/TSX syntax transpilation: 46 files, zero syntax diagnostics
- JavaScript/MJS syntax checks: passed
- Teams manifest packaging smoke test: passed; archive contained exactly `manifest.json`, `icon-color.png`, and `icon-outline.png`
- Configuration-doctor smoke test: passed with non-secret placeholder required values
- Secret-pattern scan: passed
- Root ZIP integrity and path-safety checks: passed; 99 root-ready entries with no absolute paths, traversal segments, wrapper directory, dependencies, build output, or environment secrets

## Dependency-backed typecheck and production build

`npm install --no-audit --no-fund` was attempted. The sandbox package proxy returned:

```text
403 Forbidden - GET https://packagefeedproxy.microsoft.io/npm/@types%2fnode
```

Because dependencies could not be installed, `npm run typecheck` and `npm run build` could not complete in this container. The global TypeScript compiler was also run; after dependency/type-resolution errors were excluded, it reported no project-specific diagnostics beyond the expected missing Next.js CSS module declaration.

Run the authoritative dependency-backed check in GitHub Codespaces:

```bash
npm install
npm run verify
```

The `verify` script runs strict TypeScript checking, Phase 3 static checks, accessibility guardrails, and the Next.js production build.

## Required manual verification

- Published Copilot Studio agent, Direct Line secret, exact trusted origins, WebSocket and polling fallback
- SharePoint/OneDrive permission behavior in the approved external source gateway
- Durable telemetry collector, dashboard access, retention, and alerts
- Optional server translation credentials and all language pairs
- Power Automate workflows and consequential-action controls
- Native Teams agent installation and tenant approval
- Teams personal-tab package in Developer Portal
- NVDA, JAWS, VoiceOver, keyboard-only, high contrast, reduced motion, and 200%/400% zoom
- Security review, DLP, privacy/terms approval, penetration testing, and named operational ownership
