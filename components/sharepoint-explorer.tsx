"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, DragEvent, FormEvent } from "react";
import { localKnowledgeUrl } from "@/lib/source-links";
import { CheckIcon, ChevronIcon, CloseIcon, DownloadIcon, MoreIcon, OpenIcon, PencilIcon, PlusIcon, RefreshIcon, SearchIcon, TrashIcon } from "@/components/icons";

export type LibraryItem = Item;

type Item = {
  id: string;
  parentId: string | null;
  name: string;
  kind: "folder" | "file";
  modified: string;
  modifiedBy: string;
  sizeKb?: number;
  url?: string;
};

const STORAGE_PREFIX = "ask-revantage-sharepoint-v1";
const OWNER = "Shruti Gupta";
const SEEDED_AT = "2026-11-18T10:30:00.000Z";

function stamp(list: Array<Omit<Item, "modified" | "modifiedBy">>): Item[] {
  return list.map((item) => ({ ...item, modified: SEEDED_AT, modifiedBy: OWNER }));
}

export const knowledgeBaseLibrary: Item[] = stamp([
  { id: "f1", parentId: null, name: "01_Policies", kind: "folder" },
  { id: "f2", parentId: null, name: "02_Company_Data", kind: "folder" },
  { id: "f3", parentId: null, name: "03_Presentation", kind: "folder" },
  { id: "f4", parentId: null, name: "04_Catalog", kind: "folder" },
  { id: "p1", parentId: "f1", name: "Revantage_Cab_and_Office_Transport_Policy.pdf", kind: "file", sizeKb: 77.4, url: "/knowledge/Revantage_Cab_and_Office_Transport_Policy.pdf" },
  { id: "p2", parentId: "f1", name: "Revantage_Employee_Handbook_Quick_Guide.docx", kind: "file", sizeKb: 41.3 },
  { id: "p3", parentId: "f1", name: "Revantage_Hybrid_Work_and_Workplace_Access_Policy.docx", kind: "file", sizeKb: 40.8 },
  { id: "p4", parentId: "f1", name: "Revantage_Information_Security_and_Acceptable_Use_Policy.docx", kind: "file", sizeKb: 40.8 },
  { id: "p5", parentId: "f1", name: "Revantage_Leave_and_Time_Off_Policy.docx", kind: "file", sizeKb: 40.9 },
  { id: "p6", parentId: "f1", name: "Revantage_Travel_and_Expense_Policy.pdf", kind: "file", sizeKb: 76.1, url: "/knowledge/Revantage_Travel_and_Expense_Policy.pdf" },
  { id: "d1", parentId: "f2", name: "Revantage_Employee_Directory.xlsx", kind: "file", sizeKb: 10.1 },
  { id: "d2", parentId: "f2", name: "Revantage_Leave_and_Holiday_Calendar.xlsx", kind: "file", sizeKb: 10.8 },
  { id: "d3", parentId: "f2", name: "Revantage_Policy_Governance_Register.xlsx", kind: "file", sizeKb: 9.3 },
  { id: "s1", parentId: "f3", name: "Revantage_Policy_Essentials_Briefing.pptx", kind: "file", sizeKb: 369 },
  { id: "c1", parentId: "f4", name: "Revantage_Knowledge_Source_Catalog.csv", kind: "file", sizeKb: 1.73 },
  { id: "c2", parentId: "f4", name: "Revantage_Support_Directory.csv", kind: "file", sizeKb: 1.1 },
]);

export const peopleLibrary: Item[] = stamp([
  { id: "b1", parentId: null, name: "Benefits", kind: "folder" },
  { id: "b2", parentId: null, name: "Onboarding", kind: "folder" },
  { id: "b3", parentId: "b1", name: "Revantage_Health_Insurance_Summary.pdf", kind: "file", sizeKb: 112 },
  { id: "b4", parentId: "b1", name: "Revantage_Wellness_Allowance_FAQ.docx", kind: "file", sizeKb: 28.4 },
  { id: "b5", parentId: "b2", name: "Revantage_New_Joiner_Checklist.xlsx", kind: "file", sizeKb: 12.6 },
  { id: "b6", parentId: "b2", name: "Revantage_Welcome_Deck.pptx", kind: "file", sizeKb: 2140 },
]);

const newFileTypes = [
  { ext: "docx", label: "Word document", base: "New Document" },
  { ext: "xlsx", label: "Excel workbook", base: "New Workbook" },
  { ext: "pptx", label: "PowerPoint presentation", base: "New Presentation" },
];
const knownIcons = new Set(["docx", "xlsx", "pptx", "csv", "pdf"]);
const aliases: Record<string, string> = { doc: "docx", xls: "xlsx", ppt: "pptx" };
const invalidName = /[\\/:*?"<>|]/;

function extensionOf(name: string) {
  const match = /\.([a-z0-9]+)$/i.exec(name);
  return match ? match[1].toLowerCase() : "";
}

function iconFor(item: Item) {
  if (item.kind === "folder") return "/assets/file-types/sharedfolder.svg";
  const ext = aliases[extensionOf(item.name)] || extensionOf(item.name);
  return knownIcons.has(ext) ? `/assets/file-types/${ext}.svg` : "/assets/source-icons/upload.svg";
}

function formatSize(kb?: number) {
  if (kb === undefined) return "—";
  if (kb >= 1024) return `${(kb / 1024).toFixed(1)} MB`;
  return `${kb < 10 ? kb.toFixed(2).replace(/0$/, "") : kb.toFixed(1).replace(/\.0$/, "")} KB`;
}

function formatModified(value: string) {
  const time = new Date(value).getTime();
  const minutes = Math.round((Date.now() - time) / 60000);
  if (minutes < 1) return "A few seconds ago";
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
  if (minutes < 60 * 24) return `${Math.round(minutes / 60)} hours ago`;
  return new Date(value).toLocaleDateString("en-US", { month: "long", day: "numeric" });
}

function readItems(key: string, seed: Item[]): Item[] {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "null");
    return Array.isArray(value) ? value : seed;
  } catch { return seed; }
}

export function SharePointExplorer({ connectionId, name, site, seed, onClose }: { connectionId: string; name: string; site: string; seed: Item[]; onClose?: () => void }) {
  const storageKey = `${STORAGE_PREFIX}:${connectionId}`;
  const [items, setItems] = useState<Item[]>(seed);
  const [folderId, setFolderId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState("");
  const [nameError, setNameError] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [rowMenuId, setRowMenuId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [dragging, setDragging] = useState(false);
  const [syncedAt, setSyncedAt] = useState(() => new Date().toISOString());
  const [syncing, setSyncing] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const [, setTick] = useState(0);
  const uploadRef = useRef<HTMLInputElement>(null);
  const objectUrls = useRef(new Map<string, string>());

  useEffect(() => {
    setItems(readItems(storageKey, seed));
    const timer = window.setInterval(() => setTick((value) => value + 1), 30000);
    const urls = objectUrls.current;
    return () => { window.clearInterval(timer); urls.forEach((url) => URL.revokeObjectURL(url)); };
  }, [storageKey, seed]);

  useEffect(() => {
    if (!rowMenuId) return;
    const close = (event: Event) => {
      if (event instanceof KeyboardEvent) {
        if (event.key !== "Escape") return;
        document.querySelector<HTMLButtonElement>(`[data-menu-trigger="${rowMenuId}"]`)?.focus();
      } else if ((event.target as Element | null)?.closest?.(".sp-row-menu")) return;
      setRowMenuId(null);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", close); };
  }, [rowMenuId]);

  function commit(next: Item[], message: string) {
    setItems(next);
    localStorage.setItem(storageKey, JSON.stringify(next));
    setSyncedAt(new Date().toISOString());
    setAnnouncement(message);
  }

  const children = useMemo(() => items
    .filter((item) => item.parentId === folderId)
    .sort((a, b) => (a.kind === b.kind ? a.name.localeCompare(b.name, undefined, { numeric: true }) : a.kind === "folder" ? -1 : 1)), [items, folderId]);

  const needle = query.trim().toLowerCase();
  const listed = useMemo(() => (needle ? items
    .filter((item) => item.name.toLowerCase().includes(needle))
    .sort((a, b) => (a.kind === b.kind ? a.name.localeCompare(b.name, undefined, { numeric: true }) : a.kind === "folder" ? -1 : 1)) : children), [needle, items, children]);

  function pathOf(item: Item) {
    const parts: string[] = ["Documents"];
    const trail: string[] = [];
    let cursor = items.find((entry) => entry.id === item.parentId);
    while (cursor) { trail.unshift(cursor.name); const parent = cursor.parentId; cursor = items.find((entry) => entry.id === parent); }
    return [...parts, ...trail].join(" / ");
  }

  function openFolder(id: string | null) {
    setFolderId(id);
    setQuery("");
  }

  const breadcrumbs = useMemo(() => {
    const trail: Item[] = [];
    let cursor = items.find((item) => item.id === folderId);
    while (cursor) { trail.unshift(cursor); const parent = cursor.parentId; cursor = items.find((item) => item.id === parent); }
    return trail;
  }, [items, folderId]);

  const rootFolders = items.filter((item) => item.parentId === null && item.kind === "folder").sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  const countIn = (id: string) => items.filter((item) => item.parentId === id).length;
  const currentFolderName = breadcrumbs.at(-1)?.name || "Documents";
  const totalFiles = items.filter((item) => item.kind === "file").length;

  function uniqueName(name: string, parentId: string | null, ignoreId?: string) {
    const taken = new Set(items.filter((item) => item.parentId === parentId && item.id !== ignoreId).map((item) => item.name.toLowerCase()));
    if (!taken.has(name.toLowerCase())) return name;
    const ext = extensionOf(name);
    const stem = ext ? name.slice(0, -(ext.length + 1)) : name;
    for (let index = 1; ; index += 1) {
      const candidate = `${stem} (${index})${ext ? `.${ext}` : ""}`;
      if (!taken.has(candidate.toLowerCase())) return candidate;
    }
  }

  function create(kind: Item["kind"], name: string) {
    const item: Item = { id: crypto.randomUUID(), parentId: folderId, kind, name: uniqueName(name, folderId), modified: new Date().toISOString(), modifiedBy: OWNER, sizeKb: kind === "file" ? 0 : undefined };
    commit([...items, item], `Created ${item.name} in ${currentFolderName}.`);
    setMenuOpen(false);
    startRename(item);
  }

  function addFiles(files: FileList | File[]) {
    const list = Array.from(files);
    if (!list.length) return;
    let next = [...items];
    for (const file of list) {
      const taken = new Set(next.filter((item) => item.parentId === folderId).map((item) => item.name.toLowerCase()));
      let name = file.name;
      for (let index = 1; taken.has(name.toLowerCase()); index += 1) { const ext = extensionOf(file.name); const stem = ext ? file.name.slice(0, -(ext.length + 1)) : file.name; name = `${stem} (${index})${ext ? `.${ext}` : ""}`; }
      const id = crypto.randomUUID();
      objectUrls.current.set(id, URL.createObjectURL(file));
      next = [...next, { id, parentId: folderId, kind: "file", name, modified: new Date().toISOString(), modifiedBy: OWNER, sizeKb: Math.max(0.01, Math.round((file.size / 1024) * 100) / 100) }];
    }
    commit(next, `Uploaded ${list.length} file${list.length === 1 ? "" : "s"} to ${currentFolderName}.`);
  }

  function onUpload(event: ChangeEvent<HTMLInputElement>) {
    if (event.target.files) addFiles(event.target.files);
    event.target.value = "";
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    if (event.dataTransfer.files?.length) addFiles(event.dataTransfer.files);
  }

  function startRename(item: Item) {
    setConfirmDeleteId(null);
    setRenamingId(item.id);
    setDraftName(item.name);
    setNameError("");
  }

  function saveRename(event: FormEvent, item: Item) {
    event.preventDefault();
    const name = draftName.trim();
    if (!name) { setNameError("Enter a name."); return; }
    if (invalidName.test(name)) { setNameError('Names can’t contain \\ / : * ? " < > |'); return; }
    const finalName = uniqueName(name, item.parentId, item.id);
    setRenamingId(null);
    if (finalName === item.name) return;
    commit(items.map((entry) => entry.id === item.id ? { ...entry, name: finalName, modified: new Date().toISOString(), modifiedBy: OWNER } : entry), `Renamed to ${finalName}.`);
  }

  function remove(item: Item) {
    const doomed = new Set([item.id]);
    let grew = true;
    while (grew) { grew = false; for (const entry of items) if (entry.parentId && doomed.has(entry.parentId) && !doomed.has(entry.id)) { doomed.add(entry.id); grew = true; } }
    doomed.forEach((id) => { const url = objectUrls.current.get(id); if (url) { URL.revokeObjectURL(url); objectUrls.current.delete(id); } });
    setConfirmDeleteId(null);
    if (folderId && doomed.has(folderId)) setFolderId(item.parentId);
    commit(items.filter((entry) => !doomed.has(entry.id)), `Deleted ${item.name}.`);
  }

  function sync() {
    setSyncing(true);
    window.setTimeout(() => { setSyncing(false); setSyncedAt(new Date().toISOString()); setAnnouncement("SharePoint library is up to date."); }, 900);
  }

  function restoreSample() {
    objectUrls.current.forEach((url) => URL.revokeObjectURL(url));
    objectUrls.current.clear();
    setFolderId(null);
    setRenamingId(null);
    setConfirmDeleteId(null);
    commit(seed, "Restored the original folders.");
  }

  const openUrl = (item: Item) => item.url || objectUrls.current.get(item.id) || (item.kind === "file" ? localKnowledgeUrl(item.name) : undefined);

  return <section className="vx-card sp-explorer" id="sharepoint-explorer" aria-labelledby="sp-title">
    <header className="sp-header">
      <span className="vx-source-icon is-large"><img src="/assets/source-icons/sharepoint.svg" alt="" width="30" height="30"/></span>
      <div className="sp-heading">
        <div className="sp-title-row"><h3 id="sp-title">{name}</h3><span className="vx-pill is-success"><span className="vx-dot" aria-hidden="true"/>Connected</span></div>
        <p className="vx-mono">{site}</p>
      </div>
      <div className="sp-header-meta">
        <span>{syncing ? "Syncing…" : `Synced ${formatModified(syncedAt).toLowerCase()}`}</span>
        <button type="button" className="vx-button is-secondary is-icon" onClick={sync} disabled={syncing} aria-label="Sync SharePoint library"><RefreshIcon size={15} className={syncing ? "vx-spin" : undefined}/></button>
        {onClose && <button type="button" className="vx-button is-ghost is-icon" onClick={onClose} aria-label={`Close ${name} files`} title="Close"><CloseIcon size={16}/></button>}
      </div>
    </header>

    <div className="sp-toolbar">
      <div className="sp-new">
        <button type="button" className="vx-button is-primary is-small" aria-haspopup="menu" aria-expanded={menuOpen} onClick={() => setMenuOpen((value) => !value)}><PlusIcon size={14}/>New</button>
        {menuOpen && <div className="sp-menu" role="menu" onKeyDown={(event) => { if (event.key === "Escape") setMenuOpen(false); }}>
          <button type="button" role="menuitem" onClick={() => create("folder", "New folder")}><img src="/assets/file-types/folder.svg" alt="" width="20" height="20"/>Folder</button>
          {newFileTypes.map((type) => <button type="button" role="menuitem" key={type.ext} onClick={() => create("file", `${type.base}.${type.ext}`)}><img src={`/assets/file-types/${type.ext}.svg`} alt="" width="20" height="20"/>{type.label}</button>)}
        </div>}
      </div>
      <button type="button" className="vx-button is-secondary is-small" onClick={() => uploadRef.current?.click()}><DownloadIcon size={14} className="sp-upload-icon"/>Upload</button>
      <input ref={uploadRef} type="file" multiple hidden onChange={onUpload}/>
      <label className="vx-search sp-search">
        <SearchIcon size={15}/>
        <span className="sr-only">Search files in {name}</span>
        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => { if (event.key === "Escape") setQuery(""); }} placeholder="Search all folders"/>
      </label>
      <span className="sp-toolbar-spacer"/>
      <span className="sp-count" role={needle ? "status" : undefined}>{needle ? `${listed.length} result${listed.length === 1 ? "" : "s"}` : `${totalFiles} files`}</span>
      <button type="button" className="vx-button is-ghost is-small" onClick={restoreSample}>Reset library</button>
    </div>

    <div className="sp-body">
      <nav className="sp-tree" aria-label="SharePoint folders">
        <button type="button" className={folderId === null ? "is-active" : ""} aria-current={folderId === null ? "true" : undefined} onClick={() => openFolder(null)}><img src="/assets/file-types/folder.svg" alt="" width="18" height="18"/>Documents</button>
        {rootFolders.map((folder) => <button type="button" key={folder.id} className={`is-child ${breadcrumbs.some((crumb) => crumb.id === folder.id) ? "is-active" : ""}`} aria-current={folderId === folder.id ? "true" : undefined} onClick={() => openFolder(folder.id)}><img src="/assets/file-types/folder.svg" alt="" width="18" height="18"/><span>{folder.name}</span><em>{countIn(folder.id)}</em></button>)}
      </nav>

      <div className={`sp-main ${dragging ? "is-dragging" : ""}`} onDragOver={(event) => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={onDrop}>
        {needle ? <div className="sp-breadcrumbs sp-results-head"><span>Results for “{query.trim()}” in all folders</span><button type="button" className="vx-button is-ghost is-small" onClick={() => setQuery("")}>Clear search</button></div> : <ol className="sp-breadcrumbs" aria-label="Current folder">
          <li><button type="button" onClick={() => setFolderId(null)}>Documents</button></li>
          {breadcrumbs.map((crumb) => <li key={crumb.id}><ChevronIcon size={14} aria-hidden="true"/><button type="button" onClick={() => setFolderId(crumb.id)} aria-current={crumb.id === folderId ? "page" : undefined}>{crumb.name}</button></li>)}
        </ol>}

        <table className="sp-table">
          <thead><tr><th scope="col">Name</th><th scope="col">Modified</th><th scope="col">Modified By</th><th scope="col">File size</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>
            {listed.map((item) => {
              const url = openUrl(item);
              const isRenaming = renamingId === item.id;
              const isConfirming = confirmDeleteId === item.id;
              return <tr key={item.id} className={`${isConfirming ? "is-confirming" : ""} ${rowMenuId === item.id ? "is-menu-open" : ""}`}>
                <td className="sp-name-cell">
                  <img src={iconFor(item)} alt="" width="28" height="28"/>
                  {isRenaming ? <form className="sp-rename" onSubmit={(event) => saveRename(event, item)}>
                    <label className="sr-only" htmlFor={`rename-${item.id}`}>New name for {item.name}</label>
                    <input id={`rename-${item.id}`} autoFocus value={draftName} onChange={(event) => { setDraftName(event.target.value); setNameError(""); }} onKeyDown={(event) => { if (event.key === "Escape") setRenamingId(null); }} onFocus={(event) => { const ext = extensionOf(event.target.value); event.target.setSelectionRange(0, ext && item.kind === "file" ? event.target.value.length - ext.length - 1 : event.target.value.length); }} aria-invalid={Boolean(nameError)} aria-describedby={nameError ? `rename-error-${item.id}` : undefined}/>
                    <button type="submit" className="vx-button is-primary is-icon" aria-label="Save name"><CheckIcon size={14}/></button>
                    <button type="button" className="vx-button is-ghost is-icon" onClick={() => setRenamingId(null)} aria-label="Cancel rename"><CloseIcon size={14}/></button>
                    {nameError && <span className="sp-error" id={`rename-error-${item.id}`} role="alert">{nameError}</span>}
                  </form> : item.kind === "folder" ? <button type="button" className="sp-name" onClick={() => openFolder(item.id)}>{item.name}</button>
                    : url ? <a className="sp-name" href={url} target="_blank" rel="noopener noreferrer">{item.name}</a>
                    : <span className="sp-name is-static">{item.name}</span>}
                  {needle && !isRenaming && <span className="sp-path">{pathOf(item)}</span>}
                </td>
                <td>{formatModified(item.modified)}</td>
                <td>{item.modifiedBy}</td>
                <td>{item.kind === "folder" ? `${countIn(item.id)} item${countIn(item.id) === 1 ? "" : "s"}` : formatSize(item.sizeKb)}</td>
                <td className="sp-actions">
                  {isConfirming ? <span className="sp-confirm"><span>Delete{item.kind === "folder" && countIn(item.id) ? ` and its ${countIn(item.id)} items` : ""}?</span><button type="button" className="vx-button is-danger is-small" onClick={() => remove(item)}>Delete</button><button type="button" className="vx-button is-ghost is-small" onClick={() => setConfirmDeleteId(null)}>Cancel</button></span>
                    : !isRenaming && <div className="sp-row-menu">
                      <button type="button" className="vx-button is-ghost is-icon sp-more" data-menu-trigger={item.id} aria-haspopup="menu" aria-expanded={rowMenuId === item.id} aria-label={`More actions for ${item.name}`} title="More actions" onClick={() => setRowMenuId((value) => value === item.id ? null : item.id)}><MoreIcon size={18}/></button>
                      {rowMenuId === item.id && <div className="sp-menu is-row" role="menu" aria-label={`Actions for ${item.name}`}>
                        {url && <a role="menuitem" href={url} target="_blank" rel="noopener noreferrer" onClick={() => setRowMenuId(null)}><OpenIcon size={16}/>Open</a>}
                        <button type="button" role="menuitem" autoFocus={!url} onClick={() => { setRowMenuId(null); startRename(item); }}><PencilIcon size={16}/>Rename</button>
                        <button type="button" role="menuitem" className="is-danger" onClick={() => { setRowMenuId(null); setRenamingId(null); setConfirmDeleteId(item.id); }}><TrashIcon size={16}/>Delete</button>
                      </div>}
                    </div>}
                </td>
              </tr>;
            })}
          </tbody>
        </table>
        {needle && !listed.length && <div className="sp-empty"><SearchIcon size={28}/><strong>No files match “{query.trim()}”</strong><span>Check the spelling, or search for part of the file name.</span></div>}
        {!needle && !children.length && <div className="sp-empty"><img src="/assets/file-types/folder.svg" alt="" width="40" height="40"/><strong>This folder is empty</strong><span>Drag files here, or use New and Upload.</span></div>}
        <p className="sp-drop-hint" aria-hidden="true">Drop files to upload to {currentFolderName}</p>
      </div>
    </div>
    <p className="sr-only" role="status" aria-live="polite">{announcement}</p>
  </section>;
}
