"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, FormEvent, KeyboardEvent } from "react";
import { ActionModal } from "@/components/action-modal";
import type { ActionKind } from "@/components/action-modal";
import { FeedbackModal } from "@/components/feedback-modal";
import { CalendarIcon, CarIcon, CloseIcon, DownloadIcon, MicIcon, OpenIcon, RefreshIcon, SendIcon, ThumbDownIcon, ThumbUpIcon, TicketIcon, BotLogo } from "@/components/icons";
import { MarkdownMessage } from "@/components/markdown-message";
import { SourcePreview, typeName } from "@/components/source-preview";
import { BorderBeam } from "border-beam";
import { ThinkingOrb } from "thinking-orbs";
import type { OrbState } from "thinking-orbs";
import { BrowserTranslationUnavailableError, translateText } from "@/lib/browser-translation";
import { trackClientEvent } from "@/lib/client-telemetry";
import { askCopilot, createDirectLineSession, isRecoverableDirectLineError } from "@/lib/directline";
import { defaultPreferences, localeFor, PREFERENCES_EVENT, readPreferences } from "@/lib/preferences";
import type { AppPreferences } from "@/lib/preferences";
import { isPdfSource, sourceDownloadUrl, sourceViewUrl } from "@/lib/source-links";
import { fileIconFor, storeSources } from "@/lib/source-storage";
import type { ChatMessage, DirectLineSession, SourceDocument } from "@/lib/types";

type SpeechRecognitionEventLike = { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> };
type SpeechRecognitionLike = {
  lang: string; continuous: boolean; interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null; onerror: (() => void) | null; onend: (() => void) | null;
  start(): void; stop(): void;
};
type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;
declare global { interface Window { SpeechRecognition?: SpeechRecognitionConstructor; webkitSpeechRecognition?: SpeechRecognitionConstructor } }

function orbStateFor(progress: string, transport?: "websocket" | "polling"): OrbState {
  const text = progress.toLowerCase();
  if (text.includes("translat")) return "weaving";
  if (text.includes("connect")) return "connecting";
  if (text.includes("writ") || text.includes("compos") || text.includes("draft")) return "composing";
  if (text.includes("search") || text.includes("finding") || text.includes("source")) return "searching";
  return transport === "websocket" ? "composing" : "working";
}

const MESSAGE_KEY = "ask-revantage-chat-v5";
const SESSION_KEY = "ask-revantage-directline-v6";
const LEGACY_SESSION_KEYS = ["ask-revantage-directline-v5", "ask-revantage-directline-v4", "ask-revantage-directline-v3", "ask-revantage-directline-v2"];
const USER_KEY = "ask-revantage-user-v1";
const generalPrompts = ["What is the late-night cab policy?", "Summarise the employee leave policy.", "Which documents explain travel reimbursements?"];
const cabPrompts = ["How late can I cancel my cab?", "What should I do if my cab does not arrive?", "Which safety checks should I complete before boarding?"];
const leavePrompts = ["How much casual leave do employees receive?", "Can unused leave be carried forward?", "Who approves a leave request?"];
const travelPrompts = ["Which travel expenses are reimbursable?", "When are receipts required?", "Who approves an expense exception?"];
const trivia = [
  "Policy answers can include links to the documents used as sources.",
  "The Knowledge Library collects documents cited during this conversation.",
  "You can ask follow-up questions without repeating the full policy name.",
  "Ask for a summary, an eligibility rule, or the exact supporting document.",
];
const welcome: ChatMessage = { id: "welcome", role: "assistant", text: "Hi Shruti. I am Ask Revantage Bot. Ask me about policies, procedures, or internal knowledge and I will look for a grounded answer.", createdAt: new Date(0).toISOString() };

function loadMessages() {
  if (typeof window === "undefined") return [welcome];
  try { const stored = JSON.parse(sessionStorage.getItem(MESSAGE_KEY) || "[]") as ChatMessage[]; return Array.isArray(stored) && stored.length ? stored : [welcome]; }
  catch { return [welcome]; }
}
function browserUserId() { let value = localStorage.getItem(USER_KEY); if (!value) { value = crypto.randomUUID(); localStorage.setItem(USER_KEY, value); } return value; }
function validSession(value: unknown): value is DirectLineSession {
  if (!value || typeof value !== "object") return false;
  const session = value as Partial<DirectLineSession>;
  return Boolean(session.token && session.conversationId && session.userId && typeof session.expiresAt === "number" && Number.isFinite(session.expiresAt) && session.expiresAt > Date.now() + 30_000);
}
function clearPersistedSession() { sessionStorage.removeItem(SESSION_KEY); LEGACY_SESSION_KEYS.forEach((key) => sessionStorage.removeItem(key)); }
function persistSession(session: DirectLineSession) { sessionStorage.setItem(SESSION_KEY, JSON.stringify(session)); }

function SourceActions({ sources, onPreview }: { sources: SourceDocument[]; onPreview: (source: SourceDocument) => void }) {
  if (!sources.length) return null;
  return <div className="message-sources" aria-label="Supporting documents">
    <span className="source-heading">Sources <span>{sources.length}</span></span>
    <ol className="source-list">{sources.map((source, index) => {
      const viewUrl = sourceViewUrl(source);
      const downloadUrl = sourceDownloadUrl(source);
      return <li className="source-row" key={source.id}>
        <button type="button" className="source-main" onClick={() => onPreview(source)} aria-label={`Preview ${source.name}`}>
          <span className="source-index" aria-hidden="true">{index + 1}</span>
          <img className="source-file-icon" src={fileIconFor(source)} alt="" width="22" height="22"/>
          <span className="source-copy"><strong>{source.name}</strong><span>{typeName(source)}{source.excerpt ? " · cited passage" : ""}</span></span>
        </button>
        <div className="source-actions">
          {viewUrl && <a className="source-icon-button" href={viewUrl} target="_blank" rel="noopener noreferrer" aria-label={`Open ${source.name} in a new tab`} title="Open"><OpenIcon size={15}/></a>}
          {downloadUrl && <a className="source-icon-button" href={downloadUrl} target="_blank" rel="noopener noreferrer" download aria-label={`Download ${source.name}`} title="Download"><DownloadIcon size={15}/></a>}
        </div>
      </li>;
    })}</ol>
  </div>;
}

function nextQuestionPrompts(messages: ChatMessage[]) {
  const latestAnswer = [...messages].reverse().find((message) => message.role === "assistant" && message.id !== "welcome");
  const searchable = `${latestAnswer?.text || ""} ${(latestAnswer?.sources || []).map((source) => source.name).join(" ")}`.toLowerCase();
  if (/\b(cab|transport|pickup|driver)\b/.test(searchable)) return cabPrompts;
  if (/\b(leave|time off|holiday|vacation)\b/.test(searchable)) return leavePrompts;
  if (/\b(travel|expense|reimburse|receipt)\b/.test(searchable)) return travelPrompts;
  return generalPrompts;
}

export function ChatView() {
  const [messages, setMessages] = useState<ChatMessage[]>([welcome]);
  const [input, setInput] = useState("");
  const [waiting, setWaiting] = useState(false);
  const [progressText, setProgressText] = useState("Finding the best answer…");
  const [transport, setTransport] = useState<"websocket" | "polling" | undefined>(undefined);
  const [triviaIndex, setTriviaIndex] = useState(0);
  const [hydrated, setHydrated] = useState(false);
  const [preferences, setPreferences] = useState<AppPreferences>(defaultPreferences);
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState("");
  const [actionKind, setActionKind] = useState<ActionKind | null>(null);
  const [feedbackMessageId, setFeedbackMessageId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Record<string, "up" | "down">>({});
  const [toast, setToast] = useState("");
  const [previewSource, setPreviewSource] = useState<SourceDocument | null>(null);
  const closePreview = useCallback(() => setPreviewSource(null), []);
  const warmupRef = useRef<Promise<DirectLineSession | null> | null>(null);
  const sessionRef = useRef<DirectLineSession | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    setMessages(loadMessages());
    setPreferences(readPreferences());
    LEGACY_SESSION_KEYS.forEach((key) => sessionStorage.removeItem(key));
    try { const stored = JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null") as unknown; if (validSession(stored)) sessionRef.current = stored; else clearPersistedSession(); }
    catch { clearPersistedSession(); sessionRef.current = null; }
    // Start the Copilot Studio conversation in the background so the first question doesn't pay for it.
    if (!sessionRef.current) warmupRef.current = startSession().catch(() => null);
    const onPreferences = (event: Event) => setPreferences((event as CustomEvent<AppPreferences>).detail);
    window.addEventListener(PREFERENCES_EVENT, onPreferences);
    setHydrated(true);
    return () => window.removeEventListener(PREFERENCES_EVENT, onPreferences);
  }, []);

  useEffect(() => { if (!hydrated) return; sessionStorage.setItem(MESSAGE_KEY, JSON.stringify(messages)); scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" }); }, [messages, hydrated]);
  useEffect(() => { if (!waiting) return; if (matchMedia("(prefers-reduced-motion: reduce)").matches) return; const timer = setInterval(() => setTriviaIndex((index) => (index + 1) % trivia.length), 4000); return () => clearInterval(timer); }, [waiting]);
  useEffect(() => { if (!actionKind && !feedbackMessageId) requestAnimationFrame(() => inputRef.current?.focus()); }, [waiting, actionKind, feedbackMessageId, messages.length]);
  useEffect(() => { if (!toast) return; const timer = setTimeout(() => setToast(""), 4200); return () => clearTimeout(timer); }, [toast]);
  useEffect(() => {
    const isTypingTarget = (target: EventTarget | null) => target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement;
    const keyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key.toLowerCase() !== "v" || event.repeat || isTypingTarget(event.target) || actionKind || feedbackMessageId) return;
      event.preventDefault();
      if (!listening) toggleListening();
    };
    const keyUp = (event: globalThis.KeyboardEvent) => {
      if (event.key.toLowerCase() === "v" && listening && !isTypingTarget(event.target)) recognitionRef.current?.stop();
    };
    window.addEventListener("keydown", keyDown);
    window.addEventListener("keyup", keyUp);
    return () => { window.removeEventListener("keydown", keyDown); window.removeEventListener("keyup", keyUp); };
  }, [actionKind, feedbackMessageId, input, listening, preferences.language]);

  const availablePrompts = useMemo(() => nextQuestionPrompts(messages), [messages]);
  const hasStarted = messages.some((message) => message.role === "user");

  async function startSession() { const session = await createDirectLineSession(browserUserId()); sessionRef.current = session; persistSession(session); return session; }
  function resetConversation() { abortRef.current?.abort(); recognitionRef.current?.stop(); sessionRef.current = null; clearPersistedSession(); sessionStorage.removeItem(MESSAGE_KEY); setMessages([welcome]); setInput(""); setWaiting(false); warmupRef.current = startSession().catch(() => null); }

  function speakAnswer(text: string) {
    if (!preferences.readAnswersAloud || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text.replace(/[#*_`>|]/g, " "));
    utterance.lang = localeFor(preferences.language);
    window.speechSynthesis.speak(utterance);
  }

  async function submitQuestion(question: string) {
    const value = question.trim();
    if (!value || waiting) return;
    const startedAt = performance.now();
    trackClientEvent("chat.question", "chat", "success", { language: preferences.language, characters: value.length });
    const userMessage: ChatMessage = { id: crypto.randomUUID(), role: "user", text: value, createdAt: new Date().toISOString() };
    setMessages((current) => [...current, userMessage]); setInput(""); setWaiting(true); setTriviaIndex(0); setProgressText("Finding the best answer…"); setTransport(undefined); setVoiceError("");
    const controller = new AbortController(); abortRef.current = controller;
    try {
      let englishQuestion = value;
      if (preferences.language !== "en") {
        setProgressText("Translating your question to English…");
        englishQuestion = await translateText(value, preferences.language, "en");
      }
      let session = sessionRef.current;
      if ((!session || !validSession(session)) && warmupRef.current) { session = await warmupRef.current; warmupRef.current = null; }
      if (!session || !validSession(session)) { sessionRef.current = null; clearPersistedSession(); session = await startSession(); }
      let answer;
      const reportProgress = (progress: { text: string; transport?: "websocket" | "polling" }) => { setProgressText(progress.text || "Finding the best answer…"); setTransport(progress.transport); };
      try { answer = await askCopilot(session, englishQuestion, controller.signal, reportProgress); }
      catch (error) {
        if (!isRecoverableDirectLineError(error) || controller.signal.aborted) throw error;
        sessionRef.current = null; clearPersistedSession(); setProgressText("Reconnecting securely…"); session = await startSession(); answer = await askCopilot(session, englishQuestion, controller.signal, reportProgress);
      }
      sessionRef.current = answer.session; persistSession(answer.session); storeSources(answer.sources);
      let displayAnswer = answer.text;
      if (preferences.language !== "en") {
        setProgressText("Translating the answer…");
        try { displayAnswer = await translateText(answer.text, "en", preferences.language); }
        catch (error) { if (!(error instanceof BrowserTranslationUnavailableError)) throw error; displayAnswer = `${answer.text}\n\n> Browser translation is not available, so this answer is shown in English.`; }
      }
      const assistantMessage: ChatMessage = { id: crypto.randomUUID(), role: "assistant", text: displayAnswer, sources: answer.sources, createdAt: new Date().toISOString() };
      setMessages((current) => [...current, assistantMessage]);
      trackClientEvent("chat.answer", "chat", "success", { language: preferences.language, sourceCount: answer.sources.length, transport: transport || "unknown" }, Math.round(performance.now() - startedAt));
      speakAnswer(displayAnswer);
    } catch (error) {
      if ((error as Error).name !== "AbortError") {
        if (isRecoverableDirectLineError(error)) { sessionRef.current = null; clearPersistedSession(); }
        trackClientEvent("chat.answer", "chat", "failure", { language: preferences.language }, Math.round(performance.now() - startedAt));
        const text = error instanceof BrowserTranslationUnavailableError ? "Translation is not available for this language. Choose English, prepare a supported browser language pack, or ask an administrator to configure the production translation fallback." : (error as Error).message || "I could not complete that request. Please try again.";
        setMessages((current) => [...current, { id: crypto.randomUUID(), role: "assistant", text, createdAt: new Date().toISOString() }]);
      }
    } finally { setWaiting(false); abortRef.current = null; }
  }

  function onSubmit(event: FormEvent) { event.preventDefault(); void submitQuestion(input); }
  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void submitQuestion(input); } }

  function toggleListening() {
    if (listening) { recognitionRef.current?.stop(); return; }
    const Constructor = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Constructor) { setVoiceError("Voice input is not supported in this browser. You can continue typing."); return; }
    const recognition = new Constructor(); recognitionRef.current = recognition; recognition.lang = localeFor(preferences.language); recognition.continuous = false; recognition.interimResults = true;
    const original = input;
    recognition.onresult = (event) => { let transcript = ""; for (let index = 0; index < event.results.length; index += 1) transcript += event.results[index][0].transcript; setInput(`${original}${original ? " " : ""}${transcript}`); };
    recognition.onerror = () => { setVoiceError("I could not hear that clearly. Try again or continue typing."); setListening(false); };
    recognition.onend = () => { setListening(false); requestAnimationFrame(() => inputRef.current?.focus()); };
    setVoiceError(""); setListening(true); recognition.start();
  }

  async function sendPositiveFeedback(messageId: string) {
    setFeedback((current) => ({ ...current, [messageId]: "up" }));
    try { await fetch("/api/feedback", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ messageId, rating: "up" }) }); } catch { /* Feedback does not interrupt chat. */ }
    setToast("Thanks — your feedback was recorded.");
  }

  function completeAction(message: string) {
    setActionKind(null);
    setMessages((current) => [...current, { id: crypto.randomUUID(), role: "assistant", text: `**Action complete**\n\n${message}`, createdAt: new Date().toISOString() }]);
    setToast(message);
  }

  const composerButtons = <div className="composer-actions"><button type="button" className={`mic-button ${listening ? "is-listening" : ""}`} onClick={toggleListening} aria-label={listening ? "Stop voice input" : "Start voice input"} aria-pressed={listening}><MicIcon size={19}/></button><button className="send-button" disabled={!input.trim() || waiting} aria-label="Send question"><SendIcon size={19}/></button></div>;

  return <section className={`chat-stage ${hasStarted ? "has-conversation" : "is-welcome"}`} aria-label="Ask Revantage chat">
    {!hasStarted ? <div className="welcome-state"><div className="welcome-content">
      <div className="welcome-logo-panel"><Image className="welcome-logo" src="/assets/ask-revantage-wordmark-full.png" alt="Ask Revantage. One Question. One Place. One Answer." width={900} height={237} priority/></div>
      <h1 className="welcome-heading"><span>Hey Shruti!</span><span>How can I help you today?</span></h1>
      <div className="welcome-prompts" aria-label="Suggested questions">{generalPrompts.map((prompt) => <button type="button" key={prompt} onClick={() => void submitQuestion(prompt)}>{prompt}</button>)}</div>
      <BorderBeam className="welcome-beam" size="md" colorVariant="colorful" strength={1} brightness={preferences.theme === "dark" ? 1.3 : 1.7} theme={preferences.theme} duration={input.trim() ? 2.2 : 3.4}><form className="welcome-composer" onSubmit={onSubmit}><label className="sr-only" htmlFor="welcome-question">Ask a question</label><textarea ref={inputRef} id="welcome-question" autoFocus value={input} onChange={(event: ChangeEvent<HTMLTextAreaElement>) => setInput(event.target.value)} onKeyDown={handleKeyDown} placeholder="Ask about a Revantage policy or process…" rows={3}/><div className="welcome-composer-footer"><span>Enter to send · Shift + Enter for a new line</span>{composerButtons}</div></form></BorderBeam>
      {voiceError && <p className="voice-error" role="status">{voiceError}</p>}
    </div></div> : <div className="chat-beam chat-reveal"><div className="chat-widget">
      <div className="chat-widget-header"><div className="bot-avatar bot-mark is-large" aria-hidden="true"><BotLogo size={28}/></div><div className="chat-widget-title"><h2>Ask Revantage Bot</h2><p><span className={`status-dot ${waiting ? "is-busy" : ""}`}/>{waiting ? "Thinking…" : "Connected to Copilot Studio"}</p></div><button className="conversation-reset" type="button" onClick={resetConversation} disabled={waiting} title="Clear this chat and start a new Direct Line conversation"><RefreshIcon size={15}/>New conversation</button></div>
      <div className="message-list" ref={scrollRef} aria-live="polite">
        {messages.map((message) => <article className={`message ${message.role}`} key={message.id}>
          {message.role === "assistant" ? <div className="message-avatar bot bot-mark" aria-hidden="true"><BotLogo size={22}/></div> : <Image className="message-avatar" src="/assets/shruti-gupta-avatar.jpg" alt="Shruti Gupta" width={34} height={34}/>} 
          <div className="message-content"><div className="message-name">{message.role === "assistant" ? "Ask Revantage Bot" : "Shruti Gupta"}</div><div className="message-bubble">{message.role === "assistant" ? <MarkdownMessage>{message.text}</MarkdownMessage> : message.text}</div>{message.sources && <SourceActions sources={message.sources} onPreview={setPreviewSource}/>} {message.role === "assistant" && message.id !== "welcome" && <div className="message-feedback" aria-label="Rate this answer"><span>Was this helpful?</span><button type="button" className={feedback[message.id] === "up" ? "is-selected" : ""} onClick={() => void sendPositiveFeedback(message.id)} aria-label="Helpful"><ThumbUpIcon size={15}/></button><button type="button" className={feedback[message.id] === "down" ? "is-selected" : ""} onClick={() => setFeedbackMessageId(message.id)} aria-label="Not helpful"><ThumbDownIcon size={15}/></button></div>}</div>
        </article>)}
        {waiting && <article className="message assistant waiting-message"><div className="message-avatar orb-avatar"><ThinkingOrb state={orbStateFor(progressText, transport)} size={32} theme={preferences.theme === "dark" ? "dark" : "light"} aria-hidden="true"/></div><div className="message-content"><div className="message-name">Ask Revantage Bot</div><div className="thinking-line"><span className="shimmer-text">{progressText}</span></div>{preferences.announceProcessing && <span className="sr-only" role="status">{progressText}</span>}<p className="trivia"><strong>Did you know?</strong> {trivia[triviaIndex]}</p></div></article>}
        {!waiting && <div className="prompt-pills" aria-label="Suggested next questions"><span className="suggestion-label">Suggested next questions</span>{availablePrompts.map((prompt) => <button key={prompt} onClick={() => void submitQuestion(prompt)}>{prompt}</button>)}</div>}
      </div>
      <div className="quick-actions" aria-label="Employee actions"><span>Quick actions</span><button type="button" onClick={() => setActionKind("ticket")}><TicketIcon size={16}/>HR / IT ticket</button><button type="button" onClick={() => setActionKind("leave")}><CalendarIcon size={16}/>Apply for leave</button><button type="button" onClick={() => setActionKind("cab")}><CarIcon size={16}/>Book a cab</button></div>
      <div className="composer-beam"><form className="composer" onSubmit={onSubmit}><label className="sr-only" htmlFor="question">Ask a question</label><textarea ref={inputRef} id="question" autoFocus value={input} onChange={(event: ChangeEvent<HTMLTextAreaElement>) => setInput(event.target.value)} onKeyDown={handleKeyDown} placeholder={waiting ? "You can prepare your next question…" : "Ask about a Revantage policy or process…"} rows={1}/>{composerButtons}</form></div>
      {voiceError && <p className="voice-error inline" role="status">{voiceError}</p>}
      <div className="chat-footer">Answers use available knowledge sources. Verify important decisions against the source document.</div>
    </div></div>}
    {previewSource && <SourcePreview source={previewSource} onClose={closePreview}/>}
    {actionKind && <ActionModal kind={actionKind} onClose={() => setActionKind(null)} onComplete={completeAction}/>} 
    {feedbackMessageId && <FeedbackModal messageId={feedbackMessageId} onClose={() => setFeedbackMessageId(null)} onSubmitted={() => { setFeedback((current) => ({ ...current, [feedbackMessageId]: "down" })); setFeedbackMessageId(null); setToast("Thanks — your feedback was recorded."); }}/>} 
    {toast && <div className="toast" role="status">{toast}</div>}
  </section>;
}
