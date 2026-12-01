# Permission-aware SharePoint and OneDrive source gateway

Phase 3 deliberately does not implement Microsoft Entra ID or tenant authentication in the app. Instead, `POST /api/sources/search` calls an approved `SOURCE_GATEWAY_URL` when configured.

## Request sent by Ask Revantage

```json
{
  "query": "leave policy",
  "limit": 25,
  "sources": ["sharepoint", "onedrive"],
  "requirePermissionCheck": true
}
```

The app can send an opaque request context header for tracing. It never sends browser-entered credentials.

## Required gateway responsibilities

- Authenticate to Microsoft Graph using an approved mechanism outside this app.
- Restrict access to approved sites/drives and document libraries.
- Evaluate the calling employee's effective access before returning a result.
- Enforce sensitivity labels, DLP, retention, legal holds, blocked file types, and geographic requirements.
- Return only metadata and `https://` URLs that the caller may open.
- Log request, actor, site/drive, document IDs, outcome, and correlation ID without logging document contents.
- Apply global rate limits, retries, timeouts, circuit breakers, and alerting.

## Response schema

```json
{
  "documents": [
    {
      "id": "opaque-document-id",
      "name": "Leave Policy.pdf",
      "webUrl": "https://tenant.sharepoint.com/...",
      "size": 12345,
      "lastModifiedDateTime": "2026-12-01T12:00:00Z",
      "source": "sharepoint"
    }
  ]
}
```

Ask Revantage validates the shape, allows only HTTPS URLs and recognized source names, and limits the response to 25 documents. With no gateway configured, the route returns an empty, clearly marked prototype result and the bundled fictional PDFs continue to work.
