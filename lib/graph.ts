export type SourceDocumentResult = {
  id: string;
  name: string;
  webUrl: string;
  size?: number;
  lastModifiedDateTime?: string;
  source: "sharepoint" | "onedrive";
};

/**
 * Production source integration contract.
 *
 * Ask Revantage never accepts Microsoft Graph credentials in the browser and
 * does not implement tenant authentication in this phase. When configured,
 * this adapter calls an approved server-side source gateway. That gateway is
 * responsible for Microsoft Graph authentication, user/site permission checks,
 * DLP, audit, and returning only sources the caller is allowed to discover.
 */
export async function searchSourceGateway(query: string, requestContext?: string): Promise<{ mode: "live" | "prototype"; documents: SourceDocumentResult[] }> {
  const gateway = process.env.SOURCE_GATEWAY_URL;
  if (!gateway) return { mode: "prototype", documents: [] };
  const parsedGateway = new URL(gateway);
  if (parsedGateway.protocol !== "https:" && parsedGateway.hostname !== "localhost") throw new Error("The source gateway must use HTTPS outside localhost.");
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (process.env.SOURCE_GATEWAY_TOKEN) headers.authorization = `Bearer ${process.env.SOURCE_GATEWAY_TOKEN}`;
  if (requestContext) headers["x-ask-revantage-request-context"] = requestContext.slice(0, 200);
  const response = await fetch(gateway, {
    method: "POST",
    headers,
    body: JSON.stringify({ query: query.slice(0, 100), limit: 25, sources: ["sharepoint", "onedrive"], requirePermissionCheck: true }),
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`Source gateway rejected the request (${response.status}).`);
  const payload = await response.json() as { documents?: SourceDocumentResult[] };
  const documents = (payload.documents || []).filter((item) => item && typeof item.id === "string" && typeof item.name === "string" && typeof item.webUrl === "string" && item.webUrl.startsWith("https://") && ["sharepoint", "onedrive"].includes(item.source)).slice(0, 25);
  return { mode: "live", documents };
}
