# Live prototype vs production scaffolding

| Capability | Works now in the prototype | Production scaffolding included | Requires external setup |
| --- | --- | --- | --- |
| Copilot chat | Direct Line token, WebSocket, polling fallback, recovery, Markdown and citations | Rate limiting, telemetry and health hooks | Published Copilot Studio agent and Direct Line secret |
| Fictional knowledge | Three bundled PDFs and citation allowlist | Safe separation from live sources | Replace demo files only after governance approval |
| SharePoint/OneDrive | Connector forms remain simulated | Permission-enforcing source-gateway contract and search route | Approved gateway, Microsoft Graph permissions, DLP and audit outside this app |
| Analytics | Server events and Admin diagnostics work in process memory | Central sink contract, sanitized schema, durable-query boundary | Approved telemetry collector and dashboard |
| Multilingual | English and free browser translation remain available | Optional server translation fallback | Supported browser language packs or approved provider credentials |
| Employee actions | Review, confirmation and simulated references | Server webhook routing and audit events | Approved Power Automate endpoints and controls |
| Microsoft Teams | Manifest template, icons and packaging script | Native-agent deployment runbook | Copilot Studio publish, tenant approval and/or Teams app registration |
| Accessibility | Settings, live announcements, focus, targets, forced colors, reduced motion | Audit matrix and static guardrails | Manual assistive-technology validation and sign-off |
| Authentication | Not implemented in Phase 3 | None by design | A later separately approved phase |

The package never labels a simulated connector, non-durable metric, browser-only translation path, or prototype action as a completed production integration.
