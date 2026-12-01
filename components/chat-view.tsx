"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, FormEvent, KeyboardEvent } from "react";
import { BotIcon, DownloadIcon, MicIcon, OpenIcon, RefreshIcon, SendIcon } from "@/components/icons";
import { MarkdownMessage } from "@/components/markdown-message";
import { askCopilot, createDirectLineSession, isRecoverableDirectLineError } from "@/lib/directline";
import { isPdfSource, sourceDownloadUrl, sourceViewUrl } from "@/lib/source-links";
import { fileIconFor, storeSources } from "@/lib/source-storage";
import type { ChatMessage, DirectLineSession } from "@/lib/types";
import { useSettings } from "@/components/settings-context";
import { translatorCode } from "@/lib/languages";

const MESSAGE_KEY = "ask-revantage-chat-v4";
const SESSION_KEY = "ask-revantage-directline-v5";
const LEGACY_SESSION_KEYS = ["ask-revantage-directline-v4", "ask-revantage-directline-v3", "ask-revantage-directline-v2"];
const USER_KEY = "ask-revantage-user-v1";
const generalPrompts = [
  "What is the late-night cab policy?",
  "Summarise the employee leave policy.",
  "Which documents explain travel reimbursements?",
];
const cabPrompts = [
  "How late can I cancel my cab?",
  "What should I do if my cab does not arrive?",
  "Which safety checks should I complete before boarding?",
];
const leavePrompts = [
  "How much casual leave do employees receive?",
  "Can unused leave be carried forward?",
  "Who approves a leave request?",
];
const travelPrompts = [
  "Which travel expenses are reimbursable?",
  "When are receipts required?",
  "Who approves an expense exception?",
];
const trivia = [
  "Policy answers can include links to the documents used as sources.",
  "The Knowledge Library collects documents cited during this conversation.",
  "You can ask follow-up questions without repeating the full policy name.",
  "Ask for a summary, an eligibility rule, or the exact supporting document.",
];
const welcome: ChatMessage = {
  id: "welcome",
  role: "assistant",
  text: "Hi Shruti. I am Ask Revantage Bot. Ask me about policies, procedures, or internal knowledge and I will look for a grounded answer.",
  createdAt: new Date(0).toISOString(),
};

function loadMessages() {
  if (typeof window === "undefined") return [welcome];
  try {
    const stored = JSON.parse(sessionStorage.getItem(MESSAGE_KEY) || "[]") as ChatMessage[];
    return Array.isArray(stored) && stored.length ? stored : [welcome];
  } catch { return [welcome]; }
}

function browserUserId() {
  let value = localStorage.getItem(USER_KEY);
  if (!value) { value = crypto.randomUUID(); localStorage.setItem(USER_KEY, value); }
  return value;
}

function validSession(value: unknown): value is DirectLineSession {
  if (!value || typeof value !== "object") return false;
  const session = value as Partial<DirectLineSession>;
  return Boolean(
    session.token && session.conversationId && session.userId &&
    typeof session.expiresAt === "number" && Number.isFinite(session.expiresAt) &&
    session.expiresAt > Date.now() + 30_000,
  );
}

function clearPersistedSession() {
  sessionStorage.removeItem(SESSION_KEY);
  LEGACY_SESSION_KEYS.forEach((key) => sessionStorage.removeItem(key));
}

function persistSession(session: DirectLineSession) {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

function SourceActions({ sources }: { sources: NonNullable<ChatMessage["sources"]> }) {
  if (!sources.length) return null;
  return <div className="message-sources" aria-label="Supporting documents">
    <span className="source-heading">Sources used</span>
    {sources.map((source) => {
      const viewUrl = sourceViewUrl(source);
      const downloadUrl = sourceDownloadUrl(source);
      const pdf = isPdfSource(source);
      const details = <><img className="source-file-icon" src={fileIconFor(source)} alt="" width="38" height="38"/><div className="source-copy"><strong>{source.name}</strong><span>{viewUrl ? (source.location || source.fileType || (pdf ? "PDF document" : "Supporting document")) : "Unavailable: no document URL was returned"}</span></div></>;
      return <div className={`source-row ${pdf ? "is-pdf" : ""}`} key={source.id}>
        {viewUrl ? <a className="source-main-link" href={viewUrl} target="_blank" rel="noopener noreferrer" aria-label={`Open ${source.name} in a new tab`}>{details}</a> : <div className="source-main-link is-disabled">{details}</div>}
        {pdf && <span className="pdf-badge">PDF</span>}
      <div className="source-actions">
          {viewUrl && <a href={viewUrl} target="_blank" rel="noopener noreferrer"><OpenIcon size={14}/>Open</a>}
          {downloadUrl && <a href={downloadUrl} target="_blank" rel="noopener noreferrer" download><DownloadIcon size={14}/>Download</a>}
      </div>
      </div>;
    })}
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
  const [triviaIndex, setTriviaIndex] = useState(0);
  const [hydrated, setHydrated] = useState(false);
  const sessionRef = useRef<DirectLineSession | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const speechRef = useRef<any>(null);
  const [listening, setListening] = useState(false);
  const { language, announceWaiting } = useSettings();

  useEffect(() => {
    setMessages(loadMessages());
    LEGACY_SESSION_KEYS.forEach((key) => sessionStorage.removeItem(key));
    try {
      const stored = JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null") as unknown;
      if (validSession(stored)) sessionRef.current = stored;
      else clearPersistedSession();
    } catch {
      clearPersistedSession();
      sessionRef.current = null;
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    sessionStorage.setItem(MESSAGE_KEY, JSON.stringify(messages));
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, hydrated]);

  useEffect(() => {
    if (!waiting) return;
    const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) return;
    const timer = setInterval(() => setTriviaIndex((index) => (index + 1) % trivia.length), 4000);
    return () => clearInterval(timer);
  }, [waiting]);

  function shortLocale(locale:string){ return translatorCode(locale); }
  async function browserTranslate(text:string, sourceLanguage:string, targetLanguage:string){
    if(sourceLanguage===targetLanguage) return text;
    const T=(window as any).Translator; if(!T) throw new Error("Built-in translation is not available in this browser. Use the latest supported desktop Chrome/Edge build or switch Ask Revantage to English.");
    const options={sourceLanguage,targetLanguage}; const availability=await T.availability(options);
    if(availability==="unavailable") throw new Error(`Translation ${sourceLanguage} → ${targetLanguage} is not available on this device.`);
    if(availability==="downloadable"||availability==="downloading") throw new Error("This language pack needs a one-time browser download. Open App Settings and click Prepare language first.");
    const translator=await T.create(options); try{return await translator.translate(text)} finally { try{translator.destroy()}catch{} }
  }
  async function detectLanguage(text:string){ const D=(window as any).LanguageDetector; if(!D) return language==="en-US"?"en":shortLocale(language); const d=await D.create({expectedInputLanguages:["en","hi","fr","de","ja","zh"]}); try{const r=await d.detect(text);return r?.[0]?.detectedLanguage||"en"} finally{try{d.destroy()}catch{}} }
  useEffect(()=>{ const SR=(window as any).SpeechRecognition||(window as any).webkitSpeechRecognition;if(!SR)return;const r=new SR();r.continuous=false;r.interimResults=true;r.lang=language;r.onresult=(e:any)=>{let t="";for(let i=e.resultIndex;i<e.results.length;i++)t+=e.results[i][0].transcript;setInput(t)};r.onend=()=>setListening(false);r.onerror=()=>setListening(false);speechRef.current=r;return()=>{try{r.abort()}catch{}}},[language]);
  function startVoice(){if(!speechRef.current||waiting)return;try{speechRef.current.lang=language;speechRef.current.start();setListening(true)}catch{}} function stopVoice(){try{speechRef.current?.stop()}catch{}}
  const availablePrompts = useMemo(() => nextQuestionPrompts(messages), [messages]);
  const hasStarted = messages.some((message) => message.role === "user");

  async function startSession() {
    const session = await createDirectLineSession(browserUserId());
    sessionRef.current = session;
    persistSession(session);
    return session;
  }

  function resetConversation() {
    abortRef.current?.abort();
    sessionRef.current = null;
    clearPersistedSession();
    sessionStorage.removeItem(MESSAGE_KEY);
    setMessages([welcome]);
    setInput("");
    setWaiting(false);
  }

  async function submitQuestion(question: string) {
    const value = question.trim();
    if (!value || waiting) return;
    const targetCode = translatorCode(language);
    const detectedSource = await detectLanguage(value);
    const outbound = detectedSource === "en" ? value : await browserTranslate(value, detectedSource, "en");
    const userMessage: ChatMessage = { id: crypto.randomUUID(), role: "user", text: value, createdAt: new Date().toISOString() };
    setMessages((current) => [...current, userMessage]);
    setInput("");
    setWaiting(true);
    setTriviaIndex(0);
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      let session = sessionRef.current;
      if (!session || !validSession(session)) {
        sessionRef.current = null;
        clearPersistedSession();
        session = await startSession();
      }

      let answer;
      try {
        answer = await askCopilot(session, outbound, controller.signal);
      } catch (error) {
        if (!isRecoverableDirectLineError(error) || controller.signal.aborted) throw error;
        // The token and conversation ID are one pair. Never attach a newly generated
        // token to a stale conversation ID: remove the whole persisted session and restart.
        sessionRef.current = null;
        clearPersistedSession();
        session = await startSession();
        answer = await askCopilot(session, outbound, controller.signal);
      }

      sessionRef.current = answer.session;
      persistSession(answer.session);
      storeSources(answer.sources);
      const displayAnswer = language === "en-US" ? answer.text : await browserTranslate(answer.text, "en", targetCode);
      setMessages((current) => [...current, {
        id: crypto.randomUUID(), role: "assistant", text: displayAnswer, sources: answer.sources, createdAt: new Date().toISOString(),
      }]);
    } catch (error) {
      if ((error as Error).name !== "AbortError") {
        if (isRecoverableDirectLineError(error)) {
          sessionRef.current = null;
          clearPersistedSession();
        }
        setMessages((current) => [...current, {
          id: crypto.randomUUID(), role: "assistant", text: (error as Error).message || "I could not complete that request. Please try again.", createdAt: new Date().toISOString(),
        }]);
      }
    } finally {
      setWaiting(false);
      abortRef.current = null;
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }

  function onSubmit(event: FormEvent) { event.preventDefault(); void submitQuestion(input); }

  return <section className={`chat-stage ${hasStarted ? "has-conversation" : "is-welcome"}`} aria-label="Ask Revantage chat">
    {!hasStarted ? <div className="welcome-state">
      <div className="welcome-content">
        <div className="welcome-logo-panel">
          <Image
            className="welcome-logo"
            src="/assets/ask-revantage-wordmark-full.png"
            alt="Ask Revantage. One Question. One Place. One Answer."
            width={900}
            height={237}
            priority
          />
        </div>
        <h1 className="welcome-heading"><span>Hey Shruti!</span><span>How can I help you today?</span></h1>
        <div className="welcome-prompts" aria-label="Suggested questions">
          {generalPrompts.map((prompt) => <button type="button" key={prompt} onClick={() => void submitQuestion(prompt)}>{prompt}</button>)}
        </div>
        <form className="welcome-composer" onSubmit={onSubmit}>
          <label className="sr-only" htmlFor="welcome-question">Ask a question</label>
          <textarea ref={inputRef} autoFocus id="welcome-question" value={input} onChange={(event: ChangeEvent<HTMLTextAreaElement>) => setInput(event.target.value)} onKeyDown={(event: KeyboardEvent<HTMLTextAreaElement>) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void submitQuestion(input); } }} placeholder="Ask about a Revantage policy or process..." rows={3}/>
          <div className="welcome-composer-footer"><span>Press Enter to send · Shift + Enter for a new line</span><button type="button" className={`voice-button ${listening ? "is-listening" : ""}`} onMouseDown={startVoice} onMouseUp={stopVoice} aria-label="Hold to speak"><MicIcon size={18}/></button><button type="submit" className="welcome-send-button" disabled={!input.trim()} aria-label="Send question"><SendIcon size={20}/></button></div>
        </form>
      </div>
    </div> : <div className="chat-widget chat-reveal">
      <div className="chat-widget-header">
        <div className="bot-avatar"><BotIcon size={22}/></div>
        <div className="chat-widget-title"><h2>Ask Revantage Bot</h2><p><span className="status-dot"/>Connected to Copilot Studio</p></div>
        <button className="conversation-reset" type="button" onClick={resetConversation} disabled={waiting} title="Clear this chat and start a new Direct Line conversation"><RefreshIcon size={15}/>New conversation</button>
      </div>
      <div className="message-list" ref={scrollRef} aria-live="polite">
        {messages.map((message) => <article className={`message ${message.role}`} key={message.id}>
          {message.role === "assistant" ? <div className="message-avatar bot"><BotIcon size={17}/></div> : <Image className="message-avatar" src="/assets/shruti-gupta-avatar.jpg" alt="Shruti Gupta" width={34} height={34}/>} 
          <div className="message-content"><div className="message-name">{message.role === "assistant" ? "Ask Revantage Bot" : "Shruti Gupta"}</div><div className="message-bubble">{message.role === "assistant" ? <MarkdownMessage>{message.text}</MarkdownMessage> : message.text}</div>{message.sources && <SourceActions sources={message.sources}/>}</div>
        </article>)}
        {waiting && <article className="message assistant waiting-message">
          <div className="message-avatar bot"><BotIcon size={17}/></div>
          <div className="message-content"><div className="message-name">Ask Revantage Bot</div><div className="message-bubble loading-bubble shimmer-status" role="status" aria-live="polite"><span className="shimmer-text">Searching trusted Revantage knowledge…</span></div>{announceWaiting && <span className="sr-only">Ask Revantage Bot is searching knowledge and preparing an answer.</span>}<p className="trivia"><strong>Did you know?</strong> {trivia[triviaIndex]}</p></div>
        </article>}
        {!waiting && <div className="prompt-pills" aria-label="Suggested next questions">
          <span className="suggestion-label">Suggested next questions</span>
          {availablePrompts.map((prompt) => <button key={prompt} onClick={() => void submitQuestion(prompt)}>{prompt}</button>)}
        </div>}
      </div>
      <form className="composer" onSubmit={onSubmit}>
        <label className="sr-only" htmlFor="question">Ask a question</label>
        <textarea ref={inputRef} autoFocus id="question" value={input} onChange={(event: ChangeEvent<HTMLTextAreaElement>) => setInput(event.target.value)} onKeyDown={(event: KeyboardEvent<HTMLTextAreaElement>) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void submitQuestion(input); } }} placeholder="Ask about a Revantage policy or process..." rows={1} disabled={waiting}/>
        <button type="button" className={`voice-button ${listening ? "is-listening" : ""}`} onMouseDown={startVoice} onMouseUp={stopVoice} onTouchStart={startVoice} onTouchEnd={stopVoice} aria-label="Hold to speak"><MicIcon size={18}/></button><button type="submit" className="send-button" disabled={!input.trim() || waiting} aria-label="Send question"><SendIcon size={19}/></button>
      </form>
      <div className="chat-footer">Answers use available knowledge sources. Verify important decisions against the source document.</div>
    </div>}
  </section>;
}
