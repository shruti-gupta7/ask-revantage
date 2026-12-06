"use client";

import { useEffect, useRef } from "react";
import { CloseIcon, DownloadIcon, OpenIcon } from "@/components/icons";
import { isPdfSource, sourceDownloadUrl, sourceViewUrl } from "@/lib/source-links";
import { fileIconFor } from "@/lib/source-storage";
import type { SourceDocument } from "@/lib/types";

export function typeName(source: SourceDocument) {
  const ext = (/\.([a-z0-9]+)$/i.exec(source.name)?.[1] || source.fileType || "").toLowerCase();
  if (isPdfSource(source)) return "PDF";
  if (/^docx?$|word/.test(ext)) return "Word";
  if (/^xlsx?$|^csv$|excel/.test(ext)) return ext === "csv" ? "CSV" : "Excel";
  if (/^pptx?$|powerpoint/.test(ext)) return "PowerPoint";
  return "Document";
}

export function SourcePreview({ source, onClose }: { source: SourceDocument; onClose: () => void }) {
  const viewUrl = sourceViewUrl(source);
  const downloadUrl = sourceDownloadUrl(source);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (event: globalThis.KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("keydown", onKey); previous?.focus?.(); };
  }, [onClose]);
  return <div className="source-preview-backdrop" onClick={onClose}>
    <aside className="source-preview" role="dialog" aria-modal="true" aria-labelledby="source-preview-title" onClick={(event) => event.stopPropagation()}>
      <header className="source-preview-header">
        <img src={fileIconFor(source)} alt="" width="32" height="32"/>
        <div><h2 id="source-preview-title">{source.name}</h2><p>{typeName(source)} · cited by Ask Revantage Bot</p></div>
        <button ref={closeRef} type="button" className="source-icon-button" onClick={onClose} aria-label="Close preview"><CloseIcon size={16}/></button>
      </header>
      <div className="source-preview-body">
        {source.excerpt ? <><span className="source-preview-label">Passage used for this answer</span><div className="source-preview-text">{source.excerpt}</div></>
          : <p className="source-preview-empty">Copilot Studio didn’t include the passage for this source. Ask the question again to see it.</p>}
      </div>
      {(viewUrl || downloadUrl) && <footer className="source-preview-footer">
        {downloadUrl && <a className="source-preview-button" href={downloadUrl} target="_blank" rel="noopener noreferrer" download><DownloadIcon size={15}/>Download</a>}
        {viewUrl && <a className="source-preview-button is-primary" href={viewUrl} target="_blank" rel="noopener noreferrer"><OpenIcon size={15}/>Open full document</a>}
      </footer>}
    </aside>
  </div>;
}
