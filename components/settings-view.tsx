"use client";
import { useEffect, useState } from "react";
import { AccessibilityIcon, GlobeIcon, MicIcon, MoonIcon, SunIcon, VolumeIcon } from "@/components/icons";
import { useSettings, type UiLanguage } from "@/components/settings-context";

const languages: { value: UiLanguage; label: string }[] = [
  {value:"en-US",label:"English"},{value:"hi-IN",label:"हिन्दी (Hindi)"},{value:"fr-FR",label:"Français"},{value:"de-DE",label:"Deutsch"},{value:"ja-JP",label:"日本語"},{value:"zh-CN",label:"中文 (Mandarin)"}
];

export function SettingsView() {
  const s=useSettings(); const [capture,setCapture]=useState(false);
  useEffect(()=>{ if(!capture) return; const on=(e:KeyboardEvent)=>{e.preventDefault(); if(e.key.length===1){s.setVoiceHotkey(e.key.toUpperCase());setCapture(false);}}; window.addEventListener("keydown",on); return()=>window.removeEventListener("keydown",on); },[capture,s]);
  return <section className="settings-page" aria-labelledby="settings-title">
    <header className="view-heading"><div><p className="eyebrow">Preferences</p><h1 id="settings-title">App Settings</h1><p>Personalize Ask Revantage for comfort, voice, language and accessibility.</p></div></header>
    <div className="settings-grid">
      <SettingCard icon={<SunIcon/>} title="Appearance" desc="Choose the visual theme."><div className="segmented"><button aria-pressed={!s.dark} onClick={()=>s.setDark(false)}><SunIcon size={16}/>Light</button><button aria-pressed={s.dark} onClick={()=>s.setDark(true)}><MoonIcon size={16}/>Dark</button></div></SettingCard>
      <SettingCard icon={<AccessibilityIcon/>} title="Display & readability" desc="Adjust the interface without changing content."><label>Text size<select value={s.textScale} onChange={e=>s.setTextScale(e.target.value as any)}><option value="default">Default</option><option value="large">Large</option><option value="xlarge">Extra large</option></select></label><Toggle checked={s.contrast} onChange={s.setContrast} label="High contrast"/><Toggle checked={s.dyslexia} onChange={s.setDyslexia} label="Dyslexia-friendly font"/></SettingCard>
      <SettingCard icon={<VolumeIcon/>} title="Screen reader support" desc="Make answers and processing states easier to follow."><Toggle checked={s.readAloud} onChange={s.setReadAloud} label="Automatically read answers aloud"/><Toggle checked={s.announceWaiting} onChange={s.setAnnounceWaiting} label="Announce processing status"/></SettingCard>
      <SettingCard icon={<MicIcon/>} title="Voice input" desc="Use the microphone button or hold a shortcut key while speaking."><button className="hotkey-capture" onClick={()=>setCapture(true)}>{capture ? "Press a key…" : <>Hold <kbd>{s.voiceHotkey}</kbd> to talk</>}</button><p className="setting-help">Browser speech recognition is used when supported. A text-input fallback is always available.</p></SettingCard>
      <SettingCard icon={<GlobeIcon/>} title="Language" desc="Choose recognition and response language."><label>Preferred language<select value={s.language} onChange={e=>s.setLanguage(e.target.value as UiLanguage)}>{languages.map(l=><option value={l.value} key={l.value}>{l.label}</option>)}</select></label><p className="setting-help">English, Hindi, French, German, Japanese and Mandarin are available.</p></SettingCard>
    </div>
    <div className="accessibility-audit"><AccessibilityIcon/><div><h3>Accessibility audit</h3><p>Keyboard focus, semantic landmarks, status announcements, reduced motion, contrast, scalable text, voice alternatives and read-aloud controls are built into this prototype. Test with NVDA/JAWS and axe DevTools before production rollout.</p></div></div>
  </section>;
}
function SettingCard({icon,title,desc,children}:{icon:React.ReactNode;title:string;desc:string;children:React.ReactNode}){return <article className="setting-card"><div className="setting-title"><span>{icon}</span><div><h2>{title}</h2><p>{desc}</p></div></div><div className="setting-controls">{children}</div></article>}
function Toggle({checked,onChange,label}:{checked:boolean;onChange:(v:boolean)=>void;label:string}){return <label className="toggle-row"><span>{label}</span><button type="button" role="switch" aria-checked={checked} className="toggle" onClick={()=>onChange(!checked)}><span/></button></label>}
