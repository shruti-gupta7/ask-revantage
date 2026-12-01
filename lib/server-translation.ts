export function azureTranslationConfigured() {
  return Boolean(process.env.AZURE_TRANSLATOR_KEY);
}

export async function translateOnServer(text: string, from: string, to: string) {
  const key = process.env.AZURE_TRANSLATOR_KEY;
  if (!key) throw new Error("Server translation is not configured.");
  const endpoint = (process.env.AZURE_TRANSLATOR_ENDPOINT || "https://api.cognitive.microsofttranslator.com").replace(/\/$/, "");
  const url = `${endpoint}/translate?api-version=3.0&from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`;
  const headers: Record<string, string> = { "content-type": "application/json", "Ocp-Apim-Subscription-Key": key };
  if (process.env.AZURE_TRANSLATOR_REGION) headers["Ocp-Apim-Subscription-Region"] = process.env.AZURE_TRANSLATOR_REGION;
  const response = await fetch(url, { method: "POST", headers, body: JSON.stringify([{ text }]), cache: "no-store", signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error(`Translation service rejected the request (${response.status}).`);
  const payload = await response.json() as Array<{ translations?: Array<{ text?: string }> }>;
  const translated = payload[0]?.translations?.[0]?.text;
  if (!translated) throw new Error("Translation service returned no translated text.");
  return translated;
}
