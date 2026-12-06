"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { ChangeEvent } from "react";
import { DownloadIcon, MessageIcon, OpenIcon, SearchIcon } from "@/components/icons";
import { isPdfSource, sourceDownloadUrl, sourceViewUrl } from "@/lib/source-links";
import { fileIconFor, readStoredSources } from "@/lib/source-storage";
import { SourcePreview, typeName } from "@/components/source-preview";
import type { SourceDocument } from "@/lib/types";

type Kind = "all" | "pdf" | "office" | "other";

const kindLabels: Record<Kind, string> = { all: "All", pdf: "PDF", office: "Office", other: "Other" };

function kindOf(source: SourceDocument): Exclude<Kind, "all"> {
  if (isPdfSource(source)) return "pdf";
  if (/word|excel|powerpoint|docx?|xlsx?|pptx?|csv|sharepoint|onedrive/i.test(`${source.fileType || ""} ${source.name}`)) return "office";
  return "other";
}

function typeLabel(source: SourceDocument) {
  if (isPdfSource(source)) return "PDF";
  const match = /\.([a-z0-9]{2,5})$/i.exec(source.name);
  return (source.fileType || match?.[1] || "File").toUpperCase().slice(0, 10);
}

function relativeTime(value: string) {
  const time = new Date(value).getTime();
  if (Number.isNaN(time)) return "";
  const minutes = Math.round((Date.now() - time) / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return new Date(value).toLocaleDateString([], { day: "numeric", month: "short" });
}

export function KnowledgeView() {
  const [sources, setSources] = useState<SourceDocument[]>([]);
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<Kind>("all");
  const [preview, setPreview] = useState<SourceDocument | null>(null);
  const closePreview = useCallback(() => setPreview(null), []);
  useEffect(() => {
    const refresh = () => setSources(readStoredSources());
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener("ask-revantage:sources", refresh as EventListener);
    return () => { window.removeEventListener("storage", refresh); window.removeEventListener("ask-revantage:sources", refresh as EventListener); };
  }, []);

  const counts = useMemo(() => {
    const result: Record<Kind, number> = { all: sources.length, pdf: 0, office: 0, other: 0 };
    sources.forEach((source) => { result[kindOf(source)] += 1; });
    return result;
  }, [sources]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return sources.filter((source) => (kind === "all" || kindOf(source) === kind) && `${source.name} ${source.fileType || ""} ${source.location || ""}`.toLowerCase().includes(needle));
  }, [sources, query, kind]);

  return <section className="page-content vx vx-library knowledge-page">
    <header className="vx-header">
      <div className="vx-header-copy">
        <span className="vx-eyebrow">Current conversation</span>
        <h2 className="vx-title">Knowledge Library</h2>
        <p className="vx-subtitle">Documents from Ask Revantage – Hackathon Knowledge Base appear here when Ask Revantage Bot cites them in a response.</p>
      </div>
      <div className="vx-header-meta"><span className="vx-chip">{sources.length} {sources.length === 1 ? "document" : "documents"}</span></div>
    </header>

    {sources.length > 0 && <div className="vx-toolbar">
      <label className="vx-search">
        <SearchIcon size={16}/>
        <span className="sr-only">Search knowledge sources</span>
        <input type="search" value={query} onChange={(event: ChangeEvent<HTMLInputElement>) => setQuery(event.target.value)} placeholder="Search cited documents"/>
      </label>
      <div className="vx-filter" role="group" aria-label="Filter by file type">
        {(Object.keys(kindLabels) as Kind[]).map((value) => <button key={value} type="button" className={kind === value ? "is-active" : ""} aria-pressed={kind === value} onClick={() => setKind(value)} disabled={value !== "all" && counts[value] === 0}>
          {kindLabels[value]}<span className="vx-filter-count">{counts[value]}</span>
        </button>)}
      </div>
    </div>}

    {filtered.length ? <section className="vx-card vx-doc-card" aria-label="Cited documents">
      <div className="vx-doc-head" aria-hidden="true"><span>Document</span><span>Type</span><span>Cited</span><span/></div>
      <ul className="vx-doc-list">{filtered.map((source) => {
        const viewUrl = sourceViewUrl(source);
        const downloadUrl = sourceDownloadUrl(source);
        const pdf = isPdfSource(source);
        const meta = [typeName(source), source.excerpt ? "cited passage" : ""].filter(Boolean).join(" · ");
        const body = <>
          <span className="vx-doc-icon"><img src={fileIconFor(source)} alt="" width="26" height="26"/></span>
          <span className="vx-doc-copy"><strong>{source.name}</strong><span>{meta}</span></span>
        </>;
        return <li className="vx-doc-row" key={source.id}>
          <button type="button" className="vx-doc-main document-main-link" onClick={() => setPreview(source)} aria-label={`Preview ${source.name}`}>{body}</button>
          <span className={`vx-type-badge ${pdf ? "is-pdf" : ""}`}>{typeLabel(source)}</span>
          <span className="vx-doc-time">{relativeTime(source.lastSeenAt)}</span>
          <div className="vx-doc-actions">
            {viewUrl ? <a className="vx-button is-secondary is-small" href={viewUrl} target="_blank" rel="noopener noreferrer"><OpenIcon size={14}/>Open</a> : <button type="button" className="vx-button is-secondary is-small" onClick={() => setPreview(source)}>Preview</button>}
            {downloadUrl && <a className="vx-button is-ghost is-icon" href={downloadUrl} target="_blank" rel="noopener noreferrer" download aria-label={`Download ${source.name}`} title="Download"><DownloadIcon size={15}/></a>}
          </div>
        </li>;
      })}</ul>
    </section> : <div className="vx-card vx-library-empty">
      <span className="vx-empty-icon" aria-hidden="true"><img src="/assets/source-icons/folder.svg" alt="" width="36" height="36"/></span>
      <h3>{sources.length ? "No matching documents" : "No cited documents yet"}</h3>
      <p>{sources.length ? "Try a different search term or file type." : "Ask a question in Chat. When Copilot returns supporting document metadata, it will be collected here."}</p>
      {sources.length ? <button type="button" className="vx-button is-secondary" onClick={() => { setQuery(""); setKind("all"); }}>Clear filters</button> : <Link className="vx-button is-primary" href="/"><MessageIcon size={15}/>Ask a question</Link>}
    </div>}
    {preview && <SourcePreview source={preview} onClose={closePreview}/>}
  </section>;
}
