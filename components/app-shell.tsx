"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { BookIcon, MenuIcon, MessageIcon, PanelIcon, PeopleIcon, SettingsIcon } from "@/components/icons";
import { SettingsProvider } from "@/components/settings-context";

const navigation=[
 {href:"/",label:"Ask",icon:MessageIcon},{href:"/knowledge",label:"Knowledge Library",icon:BookIcon},{href:"/people",label:"People Directory",icon:PeopleIcon},{href:"/admin",label:"Admin Dashboard",icon:SettingsIcon},{href:"/settings",label:"App Settings",icon:SettingsIcon},
];
function titleFor(p:string){if(p.startsWith("/knowledge"))return"Knowledge Library";if(p.startsWith("/people")||p.startsWith("/support"))return"People Directory";if(p.startsWith("/admin"))return"Admin Dashboard";if(p.startsWith("/settings"))return"App Settings";return"Ask Revantage"}
export function AppShell({children}:{children:React.ReactNode}){return <SettingsProvider><Shell>{children}</Shell></SettingsProvider>}
function Shell({children}:{children:React.ReactNode}){
 const pathname=usePathname(); const [collapsed,setCollapsed]=useState(false); const [mobileOpen,setMobileOpen]=useState(false);
 useEffect(()=>setMobileOpen(false),[pathname]);
 return <div className="app-shell">
  {mobileOpen&&<button className="mobile-scrim" aria-label="Close navigation" onClick={()=>setMobileOpen(false)}/>} 
  <aside className={`sidebar ${collapsed?"is-collapsed":""} ${mobileOpen?"is-open":""}`}>
   <div className="sidebar-brand"><Link href="/" className="brand-mark" aria-label="Ask Revantage home"><Image src="/assets/ask-revantage-wordmark-full.png" alt="Ask Revantage" width={186} height={49} priority/></Link></div>
   <div className="nav-label">Workspace</div>
   <nav className="primary-nav" aria-label="Primary navigation">{navigation.map(({href,label,icon:NavIcon})=>{const active=href==="/"?pathname==="/":pathname.startsWith(href)||(href==="/people"&&pathname.startsWith("/support"));return <Link key={href} href={href} className={`nav-link ${active?"active":""}`} aria-current={active?"page":undefined}><span className="nav-icon"><NavIcon size={19}/></span><span className="nav-text">{label}</span></Link>})}</nav>
   <div className="sidebar-spacer"/><div className="sidebar-user"><Image src="/assets/shruti-gupta-avatar.jpg" alt="Shruti Gupta" width={38} height={38}/><div className="nav-text"><strong>Shruti Gupta</strong><span>Corporate Tax</span></div></div>
   <button className="collapse-button" onClick={()=>setCollapsed(v=>!v)} aria-expanded={!collapsed} aria-label={collapsed?"Expand navigation":"Collapse navigation"}><PanelIcon size={18}/><span className="nav-text">Collapse</span></button>
  </aside>
  <main className="main-panel"><header className="topbar"><div className="topbar-left"><button className="icon-button mobile-menu" onClick={()=>setMobileOpen(true)} aria-label="Open navigation"><MenuIcon size={20}/></button><div><h1>{titleFor(pathname)}</h1><p>One question. One place. One answer.</p></div></div><div className="topbar-actions"><Image className="topbar-avatar" src="/assets/shruti-gupta-avatar.jpg" alt="Shruti Gupta" width={34} height={34}/></div></header><div className="workspace">{children}</div></main>
 </div>
}
