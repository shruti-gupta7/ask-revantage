"use client";

import { useEffect, useState } from "react";
import { CheckIcon, MicIcon, MoonIcon, SpeakerIcon, SunIcon } from "@/components/icons";
import { browserTranslationSupported } from "@/lib/browser-translation";
import { defaultPreferences, languageOptions, readPreferences, savePreferences } from "@/lib/preferences";
import type { AppLanguage, AppPreferences, TextSize } from "@/lib/preferences";

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (next: boolean) => void; label: string }) {
  return <button type="button" role="switch" aria-checked={checked} aria-label={label} className={`settings-toggle ${checked ? "is-on" : ""}`} onClick={() => onChange(!checked)}><span /></button>;
}

export function SettingsView() {
  const [preferences, setPreferences] = useState<AppPreferences>(defaultPreferences);
  const [translationAvailable, setTranslationAvailable] = useState(false);
  const [serverTranslationAvailable, setServerTranslationAvailable] = useState(false);

  useEffect(() => {
    setPreferences(readPreferences());
    setTranslationAvailable(browserTranslationSupported());
    fetch("/api/health", { cache: "no-store" }).then((response) => response.json()).then((value) => setServerTranslationAvailable(value?.integrations?.translation === "configured")).catch(() => setServerTranslationAvailable(false));
  }, []);

  function update(patch: Partial<AppPreferences>) {
    const next = { ...preferences, ...patch };
    setPreferences(next);
    savePreferences(next);
  }

  return <section className="page-content settings-page">
    <div className="page-heading"><div><span className="eyebrow">PREFERENCES</span><h2>App Settings</h2><p>Personalize Ask Revantage for comfort, voice, language, and accessibility.</p></div><span className="count-badge">Saved automatically</span></div>
    <div className="settings-grid">
      <article className="settings-card">
        <div className="settings-card-heading"><span className="settings-card-icon">{preferences.theme === "dark" ? <MoonIcon size={20}/> : <SunIcon size={20}/>}</span><div><h3>Appearance</h3><p>Choose the visual theme.</p></div></div>
        <div className="segmented-control" role="group" aria-label="Appearance">
          <button type="button" className={preferences.theme === "light" ? "is-active" : ""} onClick={() => update({ theme: "light" })}><SunIcon size={16}/>Light</button>
          <button type="button" className={preferences.theme === "dark" ? "is-active" : ""} onClick={() => update({ theme: "dark" })}><MoonIcon size={16}/>Dark</button>
        </div>
      </article>

      <article className="settings-card">
        <div className="settings-card-heading"><span className="settings-card-icon">Aa</span><div><h3>Display &amp; readability</h3><p>Adjust the interface without changing content.</p></div></div>
        <label className="settings-field">Text size<select value={preferences.textSize} onChange={(event) => update({ textSize: event.target.value as TextSize })}><option value="default">Default</option><option value="large">Large</option><option value="xlarge">Extra large</option></select></label>
        <div className="settings-row"><span>High contrast</span><Toggle checked={preferences.highContrast} onChange={(value) => update({ highContrast: value })} label="High contrast"/></div>
        <div className="settings-row"><span>Dyslexia-friendly font</span><Toggle checked={preferences.dyslexiaFont} onChange={(value) => update({ dyslexiaFont: value })} label="Dyslexia-friendly font"/></div>
      </article>

      <article className="settings-card">
        <div className="settings-card-heading"><span className="settings-card-icon"><SpeakerIcon size={20}/></span><div><h3>Screen reader support</h3><p>Make answers and processing states easier to follow.</p></div></div>
        <div className="settings-row"><span>Automatically read answers aloud</span><Toggle checked={preferences.readAnswersAloud} onChange={(value) => update({ readAnswersAloud: value })} label="Automatically read answers aloud"/></div>
        <div className="settings-row"><span>Announce processing status</span><Toggle checked={preferences.announceProcessing} onChange={(value) => update({ announceProcessing: value })} label="Announce processing status"/></div>
      </article>

      <article className="settings-card">
        <div className="settings-card-heading"><span className="settings-card-icon"><MicIcon size={20}/></span><div><h3>Voice input</h3><p>Use the microphone button or hold a shortcut key while speaking.</p></div></div>
        <div className="voice-shortcut">Hold <kbd>V</kbd> to talk</div>
        <p className="settings-note">Browser speech recognition is used when supported. A text-input fallback is always available.</p>
      </article>

      <article className="settings-card">
        <div className="settings-card-heading"><span className="settings-card-icon">文</span><div><h3>Language</h3><p>Translate questions and responses in the browser.</p></div></div>
        <label className="settings-field">Preferred language<select value={preferences.language} onChange={(event) => update({ language: event.target.value as AppLanguage })}>{languageOptions.map((language) => <option value={language.value} key={language.value}>{language.label}</option>)}</select></label>
        <p className={`translation-status ${translationAvailable || serverTranslationAvailable ? "is-ready" : ""}`}><CheckIcon size={14}/>{translationAvailable ? "Private browser translation is available." : serverTranslationAvailable ? "Production server translation fallback is available." : "English always works. Other languages require a supported browser language pack; a production server fallback can be configured later."}</p>
      </article>
    </div>
    <div className="accessibility-audit"><span aria-hidden="true">♿</span><div><strong>Accessibility audit</strong><p>WCAG 2.2 AA-oriented fixes include a skip link, visible focus, semantic landmarks, 44px targets, status announcements, reduced motion, contrast, scalable text, voice alternatives, and read-aloud controls. The package includes a manual audit matrix and requires NVDA, JAWS, VoiceOver, keyboard-only, zoom, and automated axe validation before production approval.</p></div></div>
  </section>;
}
