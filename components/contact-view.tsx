"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, ComponentType } from "react";
import { BuildingIcon, CarIcon, CheckIcon, CopyIcon, GraduationIcon, LaptopIcon, MailIcon, PeopleIcon, PlaneIcon, SearchIcon, ShieldIcon, WalletIcon } from "@/components/icons";

type Team = {
  name: string;
  email: string;
  description: string;
  topics: string[];
  icon: ComponentType<{ size?: number }>;
  tone: "blue" | "green" | "amber" | "violet" | "teal" | "rose" | "slate" | "indigo";
};

const teams: Team[] = [
  { name: "People & Culture", email: "people@revantage.com", description: "Leave, benefits, payroll questions, and employee policies.", topics: ["Leave", "Benefits", "Payroll", "Policies"], icon: PeopleIcon, tone: "violet" },
  { name: "Operations", email: "operations@revantage.com", description: "Office facilities, access cards, seating, and day-to-day workplace needs.", topics: ["Facilities", "Office access", "Seating"], icon: BuildingIcon, tone: "slate" },
  { name: "Transport", email: "transport@revantage.com", description: "Cab bookings, late-night drops, and office shuttle schedules.", topics: ["Cab booking", "Late-night cab", "Shuttle"], icon: CarIcon, tone: "amber" },
  { name: "IT Support", email: "itsupport@revantage.com", description: "Laptops, accounts, passwords, software, and access requests.", topics: ["Devices", "Accounts", "Software"], icon: LaptopIcon, tone: "blue" },
  { name: "Travel", email: "travel@revantage.com", description: "Business travel bookings, approvals, and visa support.", topics: ["Bookings", "Approvals", "Visas"], icon: PlaneIcon, tone: "teal" },
  { name: "Finance", email: "finance@revantage.com", description: "Expense reimbursements, invoices, and payment approvals.", topics: ["Expenses", "Reimbursements", "Invoices"], icon: WalletIcon, tone: "green" },
  { name: "Risk & Compliance", email: "compliance@revantage.com", description: "Code of conduct, controls, and policy compliance questions.", topics: ["Conduct", "Controls", "Audits"], icon: ShieldIcon, tone: "rose" },
  { name: "Learning & Development", email: "learning@revantage.com", description: "Onboarding, training programmes, and certifications.", topics: ["Onboarding", "Training", "Certifications"], icon: GraduationIcon, tone: "indigo" },
];

function mailtoFor(team: Team) {
  return `mailto:${team.email}?subject=${encodeURIComponent(`Question for ${team.name}`)}`;
}

export function ContactView() {
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  const copyTimer = useRef<number | undefined>(undefined);
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return teams;
    return teams.filter((team) => [team.name, team.email, team.description, ...team.topics].join(" ").toLowerCase().includes(needle));
  }, [query]);

  useEffect(() => () => window.clearTimeout(copyTimer.current), []);

  async function copyEmail(email: string) {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(email);
      window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopied(null), 1800);
    } catch { /* Clipboard can be blocked; the address stays visible to copy manually. */ }
  }

  return <section className="page-content vx vx-teams contact-page">
    <header className="vx-header">
      <div className="vx-header-copy">
        <span className="vx-eyebrow">Reach the right team</span>
        <h2 className="vx-title">Contact Directory</h2>
        <p className="vx-subtitle">Email a team inbox instead of an individual, so your question reaches whoever is available.</p>
      </div>
      <div className="vx-header-meta"><span className="vx-chip">{teams.length} team inboxes</span></div>
    </header>

    <label className="vx-search">
      <SearchIcon size={16}/>
      <span className="sr-only">Search teams</span>
      <input type="search" value={query} onChange={(event: ChangeEvent<HTMLInputElement>) => setQuery(event.target.value)} placeholder="Search by team or topic, e.g. cab, leave, laptop"/>
    </label>

    {filtered.length ? <ul className="vx-team-grid" aria-label="Team inboxes">{filtered.map((team) => {
      const TeamIcon = team.icon;
      return <li className="vx-team" key={team.email}>
        <div className="vx-team-top">
          <span className={`vx-team-icon is-${team.tone}`} aria-hidden="true"><TeamIcon size={20}/></span>
          <div className="vx-team-copy"><h3>{team.name}</h3><p>{team.description}</p></div>
        </div>
        <ul className="vx-team-topics" aria-label={`${team.name} topics`}>{team.topics.map((topic) => <li key={topic}>{topic}</li>)}</ul>
        <div className="vx-team-actions">
          <a className="vx-team-email" href={mailtoFor(team)} aria-label={`Email ${team.name} at ${team.email}`}><MailIcon size={16}/><span className="vx-mono">{team.email}</span></a>
          <button type="button" className="vx-button is-ghost is-icon" onClick={() => void copyEmail(team.email)} aria-label={copied === team.email ? `${team.email} copied` : `Copy ${team.email}`} title="Copy email address">{copied === team.email ? <CheckIcon size={15}/> : <CopyIcon size={15}/>}</button>
        </div>
      </li>;
    })}</ul> : <div className="vx-empty vx-team-empty"><strong>No teams match “{query}”.</strong><span>Try a broader topic, or email <a href={mailtoFor(teams[1])}>{teams[1].email}</a> and they will route it.</span></div>}

    <p className="sr-only" role="status" aria-live="polite">{copied ? `${copied} copied to clipboard` : ""}</p>
    <p className="vx-footnote">Email links open a new message in your default mail app with the subject filled in.</p>
  </section>;
}
