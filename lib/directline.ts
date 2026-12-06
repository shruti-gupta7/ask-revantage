import type { DirectLineSession, SourceDocument } from "@/lib/types";
import { extractSourcesFromActivity, mergeSourceDocuments } from "@/lib/source-parser";

type Activity = {
  id?: string;
  type?: string;
  name?: string;
  timestamp?: string;
  text?: string;
  inputHint?: string;
  deliveryMode?: string;
  replyToId?: string;
  from?: { id?: string; role?: string };
  entities?: unknown[];
  attachments?: unknown[];
  channelData?: unknown;
  suggestedActions?: unknown;
};

type ActivitySet = { activities?: Activity[]; watermark?: string };
type DirectLineFailure = { error?: { code?: string; message?: string }; code?: string; message?: string };
type StreamState = { open: boolean; closed: boolean; received: number; close: () => void };

export type DirectLineProgress = {
  stage: "connecting" | "thinking" | "progress" | "finalizing";
  text: string;
  transport?: "websocket" | "polling";
};

const BASE_URL = "https://directline.botframework.com/v3/directline";
const authHeader = (token: string) => ["Bear", "er ", token].join("");
const REFRESH_WINDOW_MS = 120_000;
const FINAL_QUIET_MS = 4_500;
const INTERMEDIATE = /^(let me|one moment|just a moment|please wait|i(?:’|'| a)m (?:checking|looking|reading|retrieving)|checking|looking up|retrieving|searching|working on|i found|gathering|processing|connecting)/i;
const sleep = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, milliseconds));

export class DirectLineError extends Error {
  constructor(
    message: string,
    readonly code: "conversation-not-found" | "token-invalid" | "session-mismatch" | "transient" | "request-failed",
    readonly status?: number,
  ) {
    super(message);
    this.name = "DirectLineError";
  }
}

export function isRecoverableDirectLineError(error: unknown) {
  return error instanceof DirectLineError && ["conversation-not-found", "token-invalid", "session-mismatch"].includes(error.code);
}

async function failureFrom(response: Response, operation: string): Promise<never> {
  const raw = await response.text().catch(() => "");
  let payload: DirectLineFailure = {};
  try { payload = raw ? JSON.parse(raw) as DirectLineFailure : {}; } catch { /* Direct Line can return plain text. */ }
  const serviceCode = payload.error?.code || payload.code || "";
  if (response.status === 404 || serviceCode === "ResourceNotFound") {
    throw new DirectLineError("The saved Copilot Studio conversation is no longer available.", "conversation-not-found", response.status);
  }
  if (response.status === 401 || response.status === 403) {
    throw new DirectLineError("The Copilot Studio conversation token is no longer valid.", "token-invalid", response.status);
  }
  if (response.status === 408 || response.status === 429 || response.status >= 500) {
    throw new DirectLineError(`Copilot Studio ${operation} is temporarily unavailable.`, "transient", response.status);
  }
  console.error(`Direct Line ${operation} failed`, response.status, serviceCode, raw.slice(0, 240));
  throw new DirectLineError(`Copilot Studio ${operation} failed (${response.status}).`, "request-failed", response.status);
}

export async function createDirectLineSession(browserUserId: string): Promise<DirectLineSession> {
  const response = await fetch("/api/directline/token", {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ userId: browserUserId }), cache: "no-store",
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error || "Could not connect to Copilot Studio.");
  }
  const value = await response.json();
  if (!value.token || !value.conversationId || !value.userId) throw new DirectLineError("Copilot Studio returned an incomplete conversation session.", "request-failed");
  return {
    token: value.token, conversationId: value.conversationId, userId: value.userId,
    expiresAt: Date.now() + Math.max(60, Number(value.expires_in) || 1800) * 1000,
    streamUrl: typeof value.streamUrl === "string" ? value.streamUrl : undefined,
    watermark: undefined,
  };
}

async function refreshDirectLineSession(session: DirectLineSession, signal?: AbortSignal) {
  const response = await fetch(`${BASE_URL}/tokens/refresh`, { method: "POST", headers: { Authorization: authHeader(session.token) }, cache: "no-store", signal });
  if (!response.ok) return failureFrom(response, "token refresh");
  const value = await response.json();
  if (!value.token || (value.conversationId && value.conversationId !== session.conversationId)) throw new DirectLineError("Copilot Studio returned a token for a different conversation.", "session-mismatch");
  session.token = value.token;
  session.expiresAt = Date.now() + Math.max(60, Number(value.expires_in) || 1800) * 1000;
  if (typeof value.streamUrl === "string") session.streamUrl = value.streamUrl;
  return session;
}

async function ensureFreshSession(session: DirectLineSession, signal?: AbortSignal) {
  if (session.expiresAt <= Date.now() + REFRESH_WINDOW_MS) await refreshDirectLineSession(session, signal);
  return session;
}

async function reconnectConversation(session: DirectLineSession, signal?: AbortSignal) {
  await ensureFreshSession(session, signal);
  const suffix = session.watermark !== undefined ? `?watermark=${encodeURIComponent(session.watermark)}` : "";
  const response = await fetch(`${BASE_URL}/conversations/${encodeURIComponent(session.conversationId)}${suffix}`, { headers: { Authorization: authHeader(session.token) }, cache: "no-store", signal });
  if (!response.ok) return failureFrom(response, "conversation reconnect");
  const value = await response.json();
  if (value.conversationId && value.conversationId !== session.conversationId) throw new DirectLineError("Copilot Studio reconnected to a different conversation.", "session-mismatch");
  if (value.token) {
    session.token = value.token;
    session.expiresAt = Date.now() + Math.max(60, Number(value.expires_in) || 1800) * 1000;
  }
  if (typeof value.streamUrl === "string") session.streamUrl = value.streamUrl;
  return session;
}

async function getActivities(session: DirectLineSession, signal?: AbortSignal): Promise<ActivitySet> {
  await ensureFreshSession(session, signal);
  const suffix = session.watermark !== undefined ? `?watermark=${encodeURIComponent(session.watermark)}` : "";
  const response = await fetch(`${BASE_URL}/conversations/${encodeURIComponent(session.conversationId)}/activities${suffix}`, { headers: { Authorization: authHeader(session.token) }, cache: "no-store", signal });
  if (!response.ok) return failureFrom(response, "activity read");
  return response.json();
}

async function drainExistingActivities(session: DirectLineSession, signal?: AbortSignal) {
  for (let page = 0; page < 20; page += 1) {
    const previous = session.watermark;
    const value = await getActivities(session, signal);
    if (value.watermark !== undefined) session.watermark = value.watermark;
    if (!(value.activities || []).length || session.watermark === previous) return;
  }
}

function textFromActivity(activity: Activity) {
  if (activity.text?.trim()) return activity.text.trim();
  const attachments = Array.isArray(activity.attachments) ? activity.attachments : [];
  for (const attachment of attachments) {
    if (!attachment || typeof attachment !== "object") continue;
    const content = (attachment as { content?: unknown }).content;
    if (!content || typeof content !== "object") continue;
    const value = content as { text?: unknown; body?: unknown[] };
    if (typeof value.text === "string") return value.text.trim();
    if (Array.isArray(value.body)) {
      const lines = value.body.flatMap((item) => item && typeof item === "object" && typeof (item as { text?: unknown }).text === "string" ? [(item as { text: string }).text] : []);
      if (lines.length) return lines.join("\n");
    }
  }
  return "";
}

function channelFlags(channelData: unknown) {
  if (!channelData || typeof channelData !== "object") return { progress: false, final: false };
  const value = channelData as Record<string, unknown>;
  const state = String(value.state || value.status || value.streamType || value.type || "").toLowerCase();
  return {
    progress: value.progress === true || value.isProgress === true || ["progress", "informative", "typing", "working", "streaming"].includes(state),
    final: value.final === true || value.isFinal === true || ["completed", "complete", "final", "done"].includes(state),
  };
}

function isProgressActivity(activity: Activity, text: string) {
  const flags = channelFlags(activity.channelData);
  return activity.type === "typing" || activity.type === "event" || activity.deliveryMode === "stream" || flags.progress || /progress|typing|status/i.test(activity.name || "") || (!!text && INTERMEDIATE.test(text));
}

function isExplicitFinal(activity: Activity) {
  const flags = channelFlags(activity.channelData);
  return flags.final || activity.inputHint === "acceptingInput" || activity.inputHint === "expectingInput";
}

function openWebSocket(streamUrl: string, onBatch: (batch: ActivitySet) => void, signal?: AbortSignal): StreamState {
  const state: StreamState = { open: false, closed: false, received: 0, close: () => undefined };
  try {
    const socket = new WebSocket(streamUrl);
    const close = () => { if (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING) socket.close(1000, "request complete"); };
    state.close = close;
    socket.onopen = () => { state.open = true; };
    socket.onmessage = (event) => {
      try { const batch = JSON.parse(String(event.data)) as ActivitySet; state.received += (batch.activities || []).length; onBatch(batch); } catch { /* Ignore malformed keepalive frames. */ }
    };
    socket.onerror = () => { state.open = false; };
    socket.onclose = () => { state.open = false; state.closed = true; };
    signal?.addEventListener("abort", close, { once: true });
  } catch { state.closed = true; }
  return state;
}

export async function askCopilot(
  session: DirectLineSession,
  text: string,
  signal?: AbortSignal,
  onProgress?: (progress: DirectLineProgress) => void,
): Promise<{ text: string; sources: SourceDocument[]; session: DirectLineSession }> {
  await ensureFreshSession(session, signal);
  await drainExistingActivities(session, signal);
  onProgress?.({ stage: "connecting", text: "Connecting to Ask Revantage…", transport: "polling" });
  try { await reconnectConversation(session, signal); } catch (error) { if (!(error instanceof DirectLineError && error.code === "transient")) throw error; }

  const sentAt = Date.now();
  const posted = await fetch(`${BASE_URL}/conversations/${encodeURIComponent(session.conversationId)}/activities`, {
    method: "POST", headers: { Authorization: authHeader(session.token), "content-type": "application/json" },
    body: JSON.stringify({ type: "message", from: { id: session.userId, role: "user" }, text, locale: "en-US" }), signal,
  });
  if (!posted.ok) return failureFrom(posted, "message send");
  const acknowledgment = await posted.json().catch(() => ({}));
  const userActivityId = acknowledgment.id as string | undefined;
  const deadline = Date.now() + 180_000;
  const seenSnapshots = new Map<string, string>();
  const candidates = new Map<string, string>();
  let candidateAt = 0;
  let explicitFinal = false;
  let turnComplete = false;
  let shortReply = "";
  let sources: SourceDocument[] = [];
  let transientFailures = 0;
  let lastPollAt = 0;
  let reconnectAttempted = false;

  const combinedCandidate = () => Array.from(candidates.values()).filter((value, index, all) => !all.some((other, otherIndex) => otherIndex !== index && other.includes(value))).join("\n\n").trim();
  const processBatch = (batch: ActivitySet) => {
    if (batch.watermark !== undefined) session.watermark = batch.watermark;
    for (const activity of batch.activities || []) {
      if (activity.id === userActivityId || activity.from?.id === session.userId) continue;
      const timestamp = activity.timestamp ? Date.parse(activity.timestamp) : Date.now();
      if (Number.isFinite(timestamp) && timestamp < sentAt - 1500) continue;
      const value = textFromActivity(activity);
      const snapshotKey = activity.id || `${activity.type}:${activity.timestamp}:${value}`;
      if (seenSnapshots.get(snapshotKey) === value) continue;
      seenSnapshots.set(snapshotKey, value);
      sources = mergeSourceDocuments([...sources, ...extractSourcesFromActivity({ ...activity, text: value || activity.text })]);
      // Copilot Studio ends every turn with a turn.complete event; answer immediately instead of waiting for a quiet period.
      if (activity.type === "event" && activity.name === "turn.complete") { turnComplete = true; continue; }
      if (activity.type !== "message" || !value) continue;
      if (isProgressActivity(activity, value)) {
        // A progress activity means the turn is still active. If a substantive
        // message arrived earlier, extend its quiet window instead of ending
        // the turn while Copilot Studio is still working.
        if (candidates.size) candidateAt = Date.now();
        onProgress?.({ stage: "progress", text: value.length > 110 ? `${value.slice(0, 107)}…` : value, transport: "websocket" });
        continue;
      }
      if (value.length < 24) { shortReply = value; continue; }
      candidates.set(activity.id || `message-${candidates.size}`, value);
      candidateAt = Date.now();
      explicitFinal = explicitFinal || isExplicitFinal(activity);
      onProgress?.({ stage: "finalizing", text: "Preparing your answer…", transport: "websocket" });
    }
  };

  let stream = session.streamUrl ? openWebSocket(session.streamUrl, processBatch, signal) : { open: false, closed: true, received: 0, close: () => undefined };
  onProgress?.({ stage: "thinking", text: "Finding the best answer…", transport: session.streamUrl ? "websocket" : "polling" });

  try {
    while (Date.now() < deadline) {
      if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
      const candidate = combinedCandidate();
      if (candidate && (turnComplete || (explicitFinal && Date.now() - candidateAt >= 700) || Date.now() - candidateAt >= FINAL_QUIET_MS)) return { text: candidate, sources, session };

      if (!candidate && turnComplete && shortReply) return { text: shortReply, sources, session };

      if (stream.closed && !reconnectAttempted && !candidate) {
        reconnectAttempted = true;
        try {
          await reconnectConversation(session, signal);
          if (session.streamUrl) { stream.close(); stream = openWebSocket(session.streamUrl, processBatch, signal); }
        } catch (error) { if (isRecoverableDirectLineError(error)) throw error; }
      }

      const pollingInterval = stream.open ? 5_000 : 1_200;
      if (Date.now() - lastPollAt >= pollingInterval) {
        lastPollAt = Date.now();
        try {
          const batch = await getActivities(session, signal);
          transientFailures = 0;
          processBatch(batch);
          if (!stream.open) onProgress?.({ stage: candidate ? "finalizing" : "thinking", text: candidate ? "Preparing your answer…" : "Finding the best answer…", transport: "polling" });
        } catch (error) {
          if (error instanceof DirectLineError && error.code === "transient" && transientFailures < 6) transientFailures += 1;
          else throw error;
        }
      }
      await sleep(250);
    }
  } finally {
    stream.close();
  }
  const candidate = combinedCandidate();
  if (candidate) return { text: candidate, sources, session };
  throw new DirectLineError("Copilot Studio did not return a final answer within three minutes. Try the question again.", "request-failed");
}
