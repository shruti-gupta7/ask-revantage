"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { CheckIcon, CloseIcon, FileIcon, MoreIcon, PlusIcon, RefreshIcon, SearchIcon, TrashIcon } from "@/components/icons";
import { SharePointExplorer, knowledgeBaseLibrary, peopleLibrary } from "@/components/sharepoint-explorer";
import type { LibraryItem } from "@/components/sharepoint-explorer";
import { analyticsPeriod, contentGaps, dailyVolume, recommendations, topicStats, usageTotals } from "@/data/admin-analytics";

type ConnectorField = {
  name: string;
  label: string;
  type?: "text" | "url" | "file" | "select";
  placeholder?: string;
  accept?: string;
  options?: string[];
  help?: string;
  detail?: boolean;
};

type SourceType = {
  name: string;
  description: string;
  icon: string;
  key: string;
  single?: boolean;
  fields: ConnectorField[];
};

type Connection = { id: string; type: string; name: string; detail: string; addedAt: string };

type RuntimeHealth = {
  checkedAt: string;
  integrations: Record<string, "configured" | "prototype" | "browser" | "missing">;
};

const CONNECTIONS_KEY = "ask-revantage-connections-v1";
const nameField = (placeholder: string): ConnectorField => ({ name: "connectionName", label: "Connection name", placeholder, help: "A short, recognisable name for this source, for example the team or site it covers." });

const sourceTypes: SourceType[] = [
  {
    name: "Copilot Studio", description: "Live knowledge-grounded agent", icon: "/assets/source-icons/copilot-studio.svg", key: "copilot", single: true,
    fields: [
      { name: "connectionName", label: "Agent display name", placeholder: "Ask Revantage Bot" },
      { name: "environmentUrl", label: "Power Platform environment URL", type: "url", placeholder: "https://org.crm.dynamics.com", help: "Use the non-secret environment URL. The Direct Line secret remains in the server environment.", detail: true },
    ],
  },
  {
    name: "Microsoft SharePoint", description: "Sites and document libraries", icon: "/assets/source-icons/sharepoint.svg", key: "sharepoint",
    fields: [
      nameField("Finance Policies"),
      { name: "siteUrl", label: "SharePoint site URL", type: "url", placeholder: "https://tenant.sharepoint.com/sites/Finance", detail: true },
      { name: "library", label: "Document library", placeholder: "Shared Documents" },
      { name: "folder", label: "Folder path (optional)", placeholder: "Policies/India" },
    ],
  },
  {
    name: "Microsoft OneDrive", description: "Folders and shared files", icon: "/assets/source-icons/onedrive.svg", key: "onedrive",
    fields: [
      nameField("Leadership shared folder"),
      { name: "folderUrl", label: "OneDrive folder URL", type: "url", placeholder: "https://tenant-my.sharepoint.com/...", detail: true },
    ],
  },
  {
    name: "Microsoft Word", description: "Word policy documents", icon: "/assets/source-icons/word.svg", key: "word",
    fields: [
      nameField("Code of conduct"),
      { name: "file", label: "Word document", type: "file", accept: ".doc,.docx,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document", detail: true },
    ],
  },
  {
    name: "Microsoft Excel", description: "Workbooks and structured data", icon: "/assets/source-icons/excel.svg", key: "excel",
    fields: [
      nameField("Holiday calendar"),
      { name: "file", label: "Excel workbook", type: "file", accept: ".xls,.xlsx,.csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv", detail: true },
    ],
  },
  {
    name: "Microsoft PowerPoint", description: "Presentations and training", icon: "/assets/source-icons/powerpoint.svg", key: "powerpoint",
    fields: [
      nameField("Policy training deck"),
      { name: "file", label: "PowerPoint presentation", type: "file", accept: ".ppt,.pptx,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation", detail: true },
    ],
  },
  {
    name: "PDF / file upload", description: "Upload a local knowledge file", icon: "/assets/source-icons/pdf.svg", key: "upload",
    fields: [
      nameField("Cab and transport policy"),
      { name: "file", label: "Knowledge file", type: "file", accept: ".pdf,.txt,.md,application/pdf,text/plain,text/markdown", detail: true },
    ],
  },
  {
    name: "Website", description: "Approved public web content", icon: "/assets/source-icons/website.svg", key: "website",
    fields: [
      nameField("Careers site"),
      { name: "url", label: "Starting URL", type: "url", placeholder: "https://example.com/policies", detail: true },
      { name: "scope", label: "Import scope", type: "select", options: ["This page only", "This path and child pages", "Full approved domain"] },
    ],
  },
];

const defaultConnections: Connection[] = [
  { id: "copilot", type: "copilot", name: "Ask Revantage Bot", detail: "Direct Line · server environment", addedAt: "2026-11-02T09:00:00.000Z" },
  { id: "sp-knowledge", type: "sharepoint", name: "Ask Revantage Knowledge Base", detail: "revantage.sharepoint.com/sites/AskRevantage", addedAt: "2026-11-18T10:30:00.000Z" },
  { id: "sp-people", type: "sharepoint", name: "People & Culture Policies", detail: "revantage.sharepoint.com/sites/PeopleCulture", addedAt: "2026-11-25T08:15:00.000Z" },
];

const seedLibraries: Record<string, LibraryItem[]> = { "sp-knowledge": knowledgeBaseLibrary, "sp-people": peopleLibrary };
const emptyLibrary: LibraryItem[] = [];

function readConnections(): Connection[] {
  try {
    const value = JSON.parse(localStorage.getItem(CONNECTIONS_KEY) || "null");
    if (!Array.isArray(value)) return defaultConnections;
    const valid = value.filter((item): item is Connection => item && typeof item.id === "string" && typeof item.type === "string" && typeof item.name === "string");
    return valid.some((item) => item.id === "copilot") ? valid : [defaultConnections[0], ...valid];
  } catch { return defaultConnections; }
}

const typeOf = (key: string) => sourceTypes.find((source) => source.key === key);
const fmt = (value: number) => value.toLocaleString("en-US");
const pct = (part: number, whole: number) => Math.round((part / Math.max(1, whole)) * 1000) / 10;

function Delta({ value, unit = "%", goodWhen = "up" }: { value: number; unit?: string; goodWhen?: "up" | "down" }) {
  const good = goodWhen === "up" ? value >= 0 : value <= 0;
  return <span className={`vx-delta ${good ? "is-good" : "is-bad"}`}>{value > 0 ? "↑" : "↓"} {Math.abs(value)}{unit}</span>;
}

function StatTile({ label, value, delta, hint }: { label: string; value: string; delta?: React.ReactNode; hint: string }) {
  return <article className="vx-stat stat-card" role="listitem">
    <span className="vx-stat-label">{label}</span>
    <strong className="vx-stat-value">{value}{delta}</strong>
    <p className="vx-stat-hint">{hint}</p>
  </article>;
}

export function AdminView() {
  const [connections, setConnections] = useState<Connection[]>(defaultConnections);
  const [addingKey, setAddingKey] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [browseId, setBrowseId] = useState<string | null>(null);
  const [sourceQuery, setSourceQuery] = useState("");
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);
  const [connMenuId, setConnMenuId] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const [health, setHealth] = useState<RuntimeHealth | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  async function loadHealth() {
    setRefreshing(true);
    setHealth(await fetch("/api/health", { cache: "no-store" }).then((response) => response.json() as Promise<RuntimeHealth>).catch(() => null));
    setRefreshing(false);
  }

  useEffect(() => {
    if (!connMenuId) return;
    const close = (event: Event) => {
      if (event instanceof KeyboardEvent) {
        if (event.key !== "Escape") return;
        document.querySelector<HTMLButtonElement>(`[data-conn-trigger="${connMenuId}"]`)?.focus();
      } else if ((event.target as Element | null)?.closest?.(".sp-row-menu")) return;
      setConnMenuId(null);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", close); };
  }, [connMenuId]);

  useEffect(() => {
    setConnections(readConnections());
    void loadHealth();
  }, []);

  const adding = useMemo(() => (addingKey ? typeOf(addingKey) ?? null : null), [addingKey]);
  const sharePoints = connections.filter((connection) => connection.type === "sharepoint");
  const browsing = sharePoints.find((connection) => connection.id === browseId) ?? null;
  const needle = sourceQuery.trim().toLowerCase();
  const visibleConnections = needle ? connections.filter((connection) => `${connection.name} ${typeOf(connection.type)?.name ?? ""} ${connection.detail}`.toLowerCase().includes(needle)) : connections;
  const typeCount = new Set(connections.map((connection) => connection.type)).size;
  const answered = usageTotals.questions - usageTotals.unanswered;
  const maxDay = Math.max(...dailyVolume.map((day) => day.answered + day.unanswered));
  const maxTopic = Math.max(...topicStats.map((topic) => topic.questions));
  const healthEntries = health ? Object.entries(health.integrations) : [];
  const healthyCount = healthEntries.filter(([, value]) => value === "configured" || value === "browser").length;

  function save(next: Connection[]) {
    setConnections(next);
    localStorage.setItem(CONNECTIONS_KEY, JSON.stringify(next));
  }

  function openForm(key: string) {
    setAddingKey(key);
    setStatus("");
    requestAnimationFrame(() => document.getElementById("connector-form")?.scrollIntoView({ behavior: "smooth", block: "nearest" }));
  }

  function browse(id: string) {
    setBrowseId(id);
    requestAnimationFrame(() => document.getElementById("sharepoint-explorer")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  function addConnection(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!adding) return;
    const data = new FormData(event.currentTarget);
    const detailField = adding.fields.find((field) => field.detail);
    const raw = detailField ? data.get(detailField.name) : null;
    const detail = raw instanceof File ? raw.name : String(raw || "").replace(/^https?:\/\//, "");
    const name = String(data.get("connectionName") || "").trim() || adding.name;
    const connection: Connection = { id: crypto.randomUUID(), type: adding.key, name, detail: detail || adding.description, addedAt: new Date().toISOString() };
    save([...connections, connection]);
    setStatus(`${name} is connected.`);
    event.currentTarget.reset();
    setAddingKey(null);
    setPickerOpen(false);
    if (adding.key === "sharepoint") browse(connection.id);
  }

  function removeConnection(connection: Connection) {
    save(connections.filter((item) => item.id !== connection.id));
    localStorage.removeItem(`ask-revantage-sharepoint-v1:${connection.id}`);
    setConfirmRemoveId(null);
    setStatus(`${connection.name} was disconnected.`);
  }

  return <section className="page-content vx vx-admin admin-page">
    <header className="vx-header">
      <div className="vx-header-copy">
        <span className="vx-eyebrow">Knowledge operations</span>
        <h2 className="vx-title">Admin Dashboard</h2>
        <p className="vx-subtitle">See how people use Ask Revantage, find the questions it can’t answer, and manage the knowledge sources behind it.</p>
      </div>
      <div className="vx-header-meta"><span className="vx-chip">{analyticsPeriod}</span></div>
    </header>

    <div className="vx-stats" role="list" aria-label={`Usage overview, ${analyticsPeriod.toLowerCase()}`}>
      <StatTile label="Total users" value={fmt(usageTotals.totalUsers)} delta={<Delta value={usageTotals.usersChange}/>} hint={`${fmt(usageTotals.activeUsers)} active · ${usageTotals.newUsers} new this period`}/>
      <StatTile label="Questions asked" value={fmt(usageTotals.questions)} delta={<Delta value={usageTotals.questionsChange}/>} hint={`About ${Math.round(usageTotals.questions / usageTotals.activeUsers * 10) / 10} per active user`}/>
      <StatTile label="Not answered" value={fmt(usageTotals.unanswered)} delta={<Delta value={usageTotals.unansweredChangePts} unit=" pts" goodWhen="down"/>} hint={`${pct(usageTotals.unanswered, usageTotals.questions)}% of questions had no grounded answer`}/>
      <StatTile label="Satisfaction" value={`${usageTotals.satisfaction}%`} delta={<Delta value={usageTotals.satisfactionChangePts} unit=" pts"/>} hint={`Thumbs up across ${fmt(usageTotals.ratedAnswers)} rated answers`}/>
    </div>

    <section className="vx-card" aria-labelledby="sources-title">
      <header className="vx-card-header">
        <div><h3 id="sources-title">Knowledge sources</h3><p>Connect as many sources of each type as you need. Every connection is listed separately.</p></div>
        <div className="vx-actions">
          <span className="vx-badge">{connections.length} connections · {typeCount} types</span>
          <button type="button" className="vx-button is-primary is-small" aria-expanded={pickerOpen} aria-controls="source-picker" onClick={() => { setPickerOpen((value) => !value); setAddingKey(null); }}><PlusIcon size={14}/>Add source</button>
        </div>
      </header>

      <div className="vx-conn-search">
        <label className="vx-search">
          <SearchIcon size={16}/>
          <span className="sr-only">Search knowledge sources</span>
          <input type="search" value={sourceQuery} onChange={(event) => setSourceQuery(event.target.value)} placeholder="Search by name, type, or site"/>
        </label>
        {needle && <span className="vx-conn-results" role="status">{visibleConnections.length} of {connections.length} sources</span>}
      </div>
      {!visibleConnections.length && <p className="vx-empty vx-conn-empty">No sources match “{sourceQuery.trim()}”.</p>}
      <ul className="vx-conn-list" aria-label="Connected sources">
        {visibleConnections.map((connection) => {
          const type = typeOf(connection.type);
          const siblings = connections.filter((item) => item.type === connection.type);
          const isConfirming = confirmRemoveId === connection.id;
          return <li className={`vx-conn ${connection.type === "sharepoint" ? "is-clickable" : ""} ${browsing?.id === connection.id ? "is-browsing" : ""} ${connMenuId === connection.id ? "is-menu-open" : ""}`} key={connection.id}>
            <span className="vx-source-icon"><img src={type?.icon || "/assets/source-icons/website.svg"} alt="" width="26" height="26"/></span>
            <div className="vx-conn-copy">
              {connection.type === "sharepoint" ? <button type="button" className="vx-conn-name" onClick={() => browse(connection.id)} aria-expanded={browsing?.id === connection.id} aria-controls="sharepoint-explorer" aria-label={`Browse files in ${connection.name}`}>{connection.name}</button> : <strong>{connection.name}</strong>}
              <span><span className="vx-conn-type">{type?.name}{siblings.length > 1 ? ` · ${siblings.indexOf(connection) + 1} of ${siblings.length}` : ""}</span><span className="vx-mono">{connection.detail}</span></span>
            </div>
            <span className="vx-pill is-success"><span className="vx-dot" aria-hidden="true"/>Connected</span>
            <div className="vx-conn-actions">
              {isConfirming ? <><span className="vx-conn-confirm">Disconnect?</span><button type="button" className="vx-button is-danger is-small" onClick={() => removeConnection(connection)}>Disconnect</button><button type="button" className="vx-button is-ghost is-small" onClick={() => setConfirmRemoveId(null)}>Cancel</button></>
                : connection.type !== "copilot" && <div className="sp-row-menu">
                  <button type="button" className="vx-button is-ghost is-icon sp-more" data-conn-trigger={connection.id} aria-haspopup="menu" aria-expanded={connMenuId === connection.id} aria-label={`More actions for ${connection.name}`} title="More actions" onClick={() => setConnMenuId((value) => value === connection.id ? null : connection.id)}><MoreIcon size={18}/></button>
                  {connMenuId === connection.id && <div className="sp-menu is-row" role="menu" aria-label={`Actions for ${connection.name}`}>
                    {connection.type === "sharepoint" && <button type="button" role="menuitem" autoFocus onClick={() => { setConnMenuId(null); browse(connection.id); }}><FileIcon size={16}/>Browse files</button>}
                    <button type="button" role="menuitem" className="is-danger" autoFocus={connection.type !== "sharepoint"} onClick={() => { setConnMenuId(null); setConfirmRemoveId(connection.id); }}><TrashIcon size={16}/>Disconnect</button>
                  </div>}
                </div>}
            </div>
          </li>;
        })}
      </ul>
      {status && <p className="vx-note is-success vx-conn-status" role="status"><CheckIcon size={15}/>{status}</p>}

      {pickerOpen && <div className="vx-picker" id="source-picker">
        <h4 className="vx-section-label">Choose a source type</h4>
        <div className="vx-source-grid">{sourceTypes.filter((source) => !source.single).map((source) => {
          const count = connections.filter((connection) => connection.type === source.key).length;
          return <article className={`vx-source ${addingKey === source.key ? "is-selected" : ""}`} key={source.key}>
            <span className="vx-source-icon"><img src={source.icon} alt={`${source.name} logo`} width="28" height="28"/></span>
            <div className="vx-source-copy"><h4>{source.name}</h4><p>{source.description}</p></div>
            {count > 0 && <span className="vx-type-count">{count} connected</span>}
            <button className="vx-button is-small is-secondary" type="button" onClick={() => openForm(source.key)} aria-expanded={addingKey === source.key} aria-controls="connector-form" aria-label={`${count ? "Add another" : "Add"} ${source.name} connection`}>
              <PlusIcon size={14}/>{count ? "Add another" : "Add"}
            </button>
          </article>;
        })}</div>
      </div>}

      {adding && <form className="vx-form connector-form" id="connector-form" onSubmit={addConnection} aria-labelledby="connector-form-title">
        <div className="vx-form-header">
          <span className="vx-source-icon is-large"><img src={adding.icon} alt="" width="32" height="32"/></span>
          <div><span className="vx-eyebrow">New connection</span><h3 id="connector-form-title">Connect {connections.some((connection) => connection.type === adding.key) ? "another " : ""}{adding.name}</h3></div>
          <button className="vx-button is-ghost is-icon" type="button" onClick={() => setAddingKey(null)} aria-label={`Close ${adding.name} setup`}><CloseIcon size={16}/></button>
        </div>
        <div className="vx-field-grid">
          {adding.fields.map((field) => <div className="vx-field" key={field.name}>
            <label htmlFor={`${adding.key}-${field.name}`}>{field.label}</label>
            {field.type === "select" ? <select id={`${adding.key}-${field.name}`} name={field.name} required defaultValue="">
              <option value="" disabled>Select an option</option>
              {field.options?.map((option) => <option value={option} key={option}>{option}</option>)}
            </select> : <input id={`${adding.key}-${field.name}`} name={field.name} type={field.type || "text"} placeholder={field.placeholder} accept={field.accept} required={!field.label.includes("optional")} aria-describedby={field.help ? `${adding.key}-${field.name}-help` : undefined}/>}
            {field.help && <small id={`${adding.key}-${field.name}-help`}>{field.help}</small>}
          </div>)}
        </div>
        <footer className="vx-card-footer">
          <div className="vx-actions"><button className="vx-button is-secondary" type="button" onClick={() => setAddingKey(null)}>Cancel</button><button className="vx-button is-primary" type="submit">Save configuration</button></div>
        </footer>
      </form>}
    </section>

    {browsing && <SharePointExplorer key={browsing.id} connectionId={browsing.id} name={browsing.name} site={browsing.detail} seed={seedLibraries[browsing.id] ?? emptyLibrary} onClose={() => setBrowseId(null)}/>}

    <section className="vx-card insights-panel" aria-labelledby="insights-title">
      <header className="vx-card-header">
        <div><h3 id="insights-title">Usage &amp; insights</h3><p>Where Ask Revantage helps, where it falls short, and what to fix next.</p></div>
        <span className="vx-badge">{analyticsPeriod}</span>
      </header>

      <div className="vx-metrics is-four">
        <div className="vx-metric"><span>Answer rate</span><strong className="vx-mono">{pct(answered, usageTotals.questions)}%</strong><p>{fmt(answered)} grounded answers</p></div>
        <div className="vx-metric"><span>Avg. response time</span><strong className="vx-mono">{usageTotals.avgResponseSeconds}s</strong><p>p95 {usageTotals.p95ResponseSeconds}s at the morning peak</p></div>
        <div className="vx-metric"><span>Sent to a team inbox</span><strong className="vx-mono">{fmt(usageTotals.handoffs)}</strong><p>From the Contact Directory after an answer</p></div>
        <div className="vx-metric"><span>Asked in another language</span><strong className="vx-mono">{usageTotals.translatedShare}%</strong><p>Translated before reaching the agent</p></div>
      </div>

      <div className="vx-split">
        <div className="vx-split-col">
          <h4 className="vx-section-label">Questions per day, last 14 days</h4>
          <div className="vx-chart" role="img" aria-label={`Daily questions over the last 14 days, from ${Math.min(...dailyVolume.map((d) => d.answered + d.unanswered))} to ${maxDay} per day. Unanswered stays between 4 and 27 per day.`}>
            {dailyVolume.map((day) => {
              const total = day.answered + day.unanswered;
              const date = new Date(`${day.date}T12:00:00`);
              return <div className="vx-chart-col" key={day.date} title={`${date.toLocaleDateString("en-US", { month: "short", day: "numeric" })}: ${total} questions, ${day.unanswered} not answered`}>
                <div className="vx-chart-bar" style={{ height: `${Math.round((total / maxDay) * 100)}%` }}>
                  <span className="is-unanswered" style={{ height: `${(day.unanswered / total) * 100}%` }}/>
                </div>
                <span className="vx-chart-label">{date.toLocaleDateString("en-US", { weekday: "narrow" })}</span>
              </div>;
            })}
          </div>
          <div className="vx-legend" aria-hidden="true"><span><i className="is-answered"/>Answered</span><span><i className="is-unanswered"/>Not answered</span></div>
        </div>
        <div className="vx-split-col">
          <h4 className="vx-section-label">Top topics</h4>
          <ul className="vx-list vx-topics">
            {topicStats.map((topic) => {
              const rate = pct(topic.unanswered, topic.questions);
              return <li className="vx-list-row vx-topic" key={topic.topic}>
                <span className="vx-topic-name">{topic.topic}</span>
                <span className="vx-bar" aria-hidden="true"><span style={{ width: `${Math.round((topic.questions / maxTopic) * 100)}%` }}/></span>
                <strong className="vx-mono">{fmt(topic.questions)}</strong>
                <span className={`vx-topic-rate ${rate >= 10 ? "is-bad" : ""}`} title="Not answered">{rate}%</span>
              </li>;
            })}
          </ul>
          <p className="vx-footnote">Right column: share of questions in that topic that were not answered.</p>
        </div>
      </div>

      <div className="vx-gaps">
        <div className="vx-gaps-head"><h4 className="vx-section-label">Most-asked questions without an answer</h4><span>{contentGaps.reduce((sum, gap) => sum + gap.asks, 0)} asks</span></div>
        <ul className="vx-list">
          {contentGaps.map((gap) => <li className="vx-gap" key={gap.question}>
            <div className="vx-gap-copy"><strong>{gap.question}</strong><span>{gap.topic} · <span className="vx-gap-fix">{gap.fix}</span></span></div>
            <span className="vx-gap-count vx-mono">{gap.asks}×</span>
            {gap.target === "sharepoint" ? <button type="button" className="vx-button is-secondary is-small" onClick={() => browse("sp-knowledge")} disabled={!sharePoints.some((connection) => connection.id === "sp-knowledge")}>Edit in SharePoint</button>
              : <button type="button" className="vx-button is-secondary is-small" onClick={() => { setPickerOpen(true); openForm("upload"); }}><PlusIcon size={14}/>Add source</button>}
          </li>)}
        </ul>
      </div>

      <div className="vx-recos">
        <h4 className="vx-section-label">What to improve next</h4>
        <ol className="vx-reco-list">
          {recommendations.map((item) => <li key={item.title}>
            <span className={`vx-impact is-${item.impact.toLowerCase()}`}>{item.impact}</span>
            <div><strong>{item.title}</strong><p>{item.detail}</p></div>
          </li>)}
        </ol>
      </div>

      <footer className="vx-card-footer vx-health">
        <span className="vx-health-summary"><span className={`vx-dot ${health ? (healthyCount === healthEntries.length ? "is-success" : "is-warning") : ""}`} aria-hidden="true"/>{health ? `System health: ${healthyCount} of ${healthEntries.length} services ready` : "Checking system health…"}</span>
        {health && <ul className="vx-health-list" aria-label="Service status">{healthEntries.map(([name, value]) => <li key={name} className={value === "missing" ? "is-bad" : value === "prototype" ? "is-warn" : ""}>{name.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase())}<span className="sr-only">: {value}</span></li>)}</ul>}
        <button type="button" className="vx-button is-ghost is-icon" onClick={() => void loadHealth()} disabled={refreshing} aria-label="Refresh system health"><RefreshIcon size={15} className={refreshing ? "vx-spin" : undefined}/></button>
      </footer>
    </section>
  </section>;
}
