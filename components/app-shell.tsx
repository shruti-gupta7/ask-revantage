"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { BrainIcon, CloseIcon, MenuIcon, MessageIcon, ContactIcon, MoonIcon, PanelIcon, SettingsIcon, SlidersIcon, SunIcon } from "@/components/icons";
import { applyPreferences, PREFERENCES_EVENT, readPreferences, savePreferences } from "@/lib/preferences";
import type { AppPreferences } from "@/lib/preferences";

const navigation = [
  { href: "/", label: "Ask", icon: MessageIcon },
  { href: "/knowledge", label: "Knowledge Library", icon: BrainIcon },
  { href: "/contact", label: "Contact Directory", icon: ContactIcon },
  { href: "/admin", label: "Admin Dashboard", icon: SettingsIcon },
  { href: "/settings", label: "App Settings", icon: SlidersIcon },
];

function titleFor(pathname: string) {
  if (pathname.startsWith("/knowledge")) return "Knowledge Library";
  if (pathname.startsWith("/contact") || pathname.startsWith("/people") || pathname.startsWith("/support")) return "Contact Directory";
  if (pathname.startsWith("/admin")) return "Admin Dashboard";
  if (pathname.startsWith("/settings")) return "App Settings";
  return "Ask Revantage";
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [preferences, setPreferences] = useState<AppPreferences | null>(null);

  useEffect(() => {
    const saved = readPreferences();
    const value = localStorage.getItem("ask-revantage-preferences-v2") ? saved : { ...saved, theme: matchMedia("(prefers-color-scheme: dark)").matches ? "dark" as const : "light" as const };
    setPreferences(value);
    applyPreferences(value);
    const onPreferences = (event: Event) => setPreferences((event as CustomEvent<AppPreferences>).detail);
    window.addEventListener(PREFERENCES_EVENT, onPreferences);
    return () => window.removeEventListener(PREFERENCES_EVENT, onPreferences);
  }, []);

  function toggleTheme() {
    const current = preferences || readPreferences();
    const next = { ...current, theme: current.theme === "dark" ? "light" as const : "dark" as const };
    setPreferences(next);
    savePreferences(next);
  }

  return <div className="app-shell">
    <a className="skip-link" href="#main-content">Skip to main content</a>
    {mobileOpen && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}
    <aside className={`sidebar ${collapsed ? "is-collapsed" : ""} ${mobileOpen ? "is-open" : ""}`}>
      <div className="sidebar-brand">
        <Link href="/" className="brand-mark" aria-label="Ask Revantage home">
          <span className="brand-r">R</span><Image className="brand-logo" src="/assets/ask-revantage-wordmark-full.png" alt="Ask Revantage" width={900} height={237} priority/>
        </Link>
        <button className="icon-button sidebar-close" onClick={() => setMobileOpen(false)} aria-label="Close navigation"><CloseIcon size={18}/></button>
      </div>
      <div className="nav-label">Workspace</div>
      <nav className="primary-nav" aria-label="Primary navigation">
        {navigation.map(({ href, label, icon: NavIcon }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href) || (href === "/contact" && (pathname.startsWith("/people") || pathname.startsWith("/support")));
          return <Link key={href} href={href} className={`nav-link ${active ? "active" : ""}`} aria-current={active ? "page" : undefined} onClick={() => setMobileOpen(false)}>
            <span className="nav-icon"><NavIcon size={19}/></span><span className="nav-text">{label}</span>
          </Link>;
        })}
      </nav>
      <div className="sidebar-spacer" />
      <div className="sidebar-user">
        <Image src="/assets/shruti-gupta-avatar.jpg" alt="Shruti Gupta" width={38} height={38}/>
        <div className="nav-text"><strong>Shruti Gupta</strong><span>Corporate Tax</span></div>
      </div>
      <button className="collapse-button" onClick={() => setCollapsed((value) => !value)} aria-label={collapsed ? "Expand navigation" : "Collapse navigation"}>
        <PanelIcon size={18}/><span className="nav-text">{collapsed ? "" : "Collapse"}</span>
      </button>
    </aside>
    <main className="main-panel" id="main-content" tabIndex={-1}>
      <header className="topbar">
        <div className="topbar-left">
          <button className="icon-button mobile-menu" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><MenuIcon size={20}/></button>
          <div><h1>{titleFor(pathname)}</h1><p>One question. One place. One answer.</p></div>
        </div>
        <div className="topbar-actions">
          <button className="icon-button" onClick={toggleTheme} aria-label={preferences?.theme === "dark" ? "Use light theme" : "Use dark theme"}>{preferences?.theme === "dark" ? <SunIcon size={19}/> : <MoonIcon size={19}/>}</button>
          <Image className="topbar-avatar" src="/assets/shruti-gupta-avatar.jpg" alt="Shruti Gupta" width={34} height={34}/>
        </div>
      </header>
      <div className="workspace">{children}</div>
    </main>
  </div>;
}
