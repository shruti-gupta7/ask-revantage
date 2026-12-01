# Ask Revantage for Microsoft Teams

This folder supports two complementary Teams deployment paths.

## Recommended: publish the same Copilot Studio agent natively

1. Publish the current Ask Revantage agent in Copilot Studio.
2. Open **Channels** and select **Teams and Microsoft 365 Copilot**.
3. Configure the name, description, icon, suggested prompts, and availability.
4. Install for a small pilot, test grounded answers, source links, actions, conversation reset, and policy behavior.
5. Submit the agent for organizational approval when the pilot is accepted.

This native path does not route Teams conversations through Vercel or Direct Line. It uses the same published Copilot Studio agent and knowledge/action configuration.

## Optional: package the web experience as a personal Teams tab

The root package includes a validated manifest template and icons. After the Vercel deployment is live, set:

```bash
export TEAMS_APP_ID="00000000-0000-0000-0000-000000000000"
export NEXT_PUBLIC_SITE_URL="https://your-app.vercel.app"
npm run package:teams
```

The output is `dist/ask-revantage-teams-app.zip`. Upload it in the Teams Developer Portal or your tenant app catalog. The script refuses non-HTTPS origins and invalid app IDs.

The web tab is an optional shell for this UI. It is not a substitute for publishing the Copilot Studio agent through its native Teams channel.
