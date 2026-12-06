"use client";

import { useEffect, useId, useRef, useState } from "react";
import { CheckIcon, MicIcon, MoonIcon, SpeakerIcon, SunIcon } from "@/components/icons";
import { browserTranslationSupported } from "@/lib/browser-translation";
import { defaultPreferences, languageOptions, readPreferences, savePreferences } from "@/lib/preferences";
import type { AppLanguage, AppPreferences, TextSize } from "@/lib/preferences";

const sections = [
  { id: "appearance", label: "Appearance" },
  { id: "readability", label: "Display & readability" },
  { id: "screen-reader", label: "Screen reader" },
  { id: "voice", label: "Voice input" },
  { id: "language", label: "Language" },
  { id: "audit", label: "Accessibility audit" },
];

const textSizes: Array<{ value: TextSize; label: string; sample: string }> = [
  { value: "default", label: "Default", sample: "Aa" },
  { value: "large", label: "Large", sample: "Aa" },
  { value: "xlarge", label: "Extra large", sample: "Aa" },
];

function Toggle({ checked, onChange, labelId, descriptionId }: { checked: boolean; onChange: (next: boolean) => void; labelId: string; descriptionId?: string }) {
  return <button type="button" role="switch" aria-checked={checked} aria-labelledby={labelId} aria-describedby={descriptionId} className={`vx-switch settings-toggle ${checked ? "is-on" : ""}`} onClick={() => onChange(!checked)}><span /></button>;
}

function SwitchRow({ title, description, checked, onChange }: { title: string; description: string; checked: boolean; onChange: (next: boolean) => void }) {
  const id = useId();
  return <div className="vx-row">
    <div className="vx-row-copy"><span id={`${id}-label`} className="vx-row-title">{title}</span><span id={`${id}-description`} className="vx-row-description">{description}</span></div>
    <Toggle checked={checked} onChange={onChange} labelId={`${id}-label`} descriptionId={`${id}-description`}/>
  </div>;
}

function SettingsCard({ id, icon, title, description, footer, children }: { id: string; icon: React.ReactNode; title: string; description: string; footer?: React.ReactNode; children: React.ReactNode }) {
  return <section className="vx-card vx-settings-card settings-card" id={id} aria-labelledby={`${id}-title`}>
    <div className="vx-card-body">
      <div className="vx-settings-heading"><span className="vx-icon-tile" aria-hidden="true">{icon}</span><div><h3 id={`${id}-title`}>{title}</h3><p>{description}</p></div></div>
      {children}
    </div>
    {footer && <footer className="vx-card-footer">{footer}</footer>}
  </section>;
}

export function SettingsView() {
  const [preferences, setPreferences] = useState<AppPreferences>(defaultPreferences);
  const [translationAvailable, setTranslationAvailable] = useState(false);
  const [serverTranslationAvailable, setServerTranslationAvailable] = useState(false);
  const [savedVisible, setSavedVisible] = useState(false);
  const [activeSection, setActiveSection] = useState(sections[0].id);
  const savedTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    setPreferences(readPreferences());
    setTranslationAvailable(browserTranslationSupported());
    fetch("/api/health", { cache: "no-store" }).then((response) => response.json()).then((value) => setServerTranslationAvailable(value?.integrations?.translation === "configured")).catch(() => setServerTranslationAvailable(false));
    return () => window.clearTimeout(savedTimer.current);
  }, []);

  useEffect(() => {
    const root = document.querySelector(".workspace");
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (visible) setActiveSection(visible.target.id);
    }, { root, rootMargin: "-10% 0px -60% 0px" });
    sections.forEach(({ id }) => { const element = document.getElementById(id); if (element) observer.observe(element); });
    return () => observer.disconnect();
  }, []);

  function update(patch: Partial<AppPreferences>) {
    const next = { ...preferences, ...patch };
    setPreferences(next);
    savePreferences(next);
    setSavedVisible(true);
    window.clearTimeout(savedTimer.current);
    savedTimer.current = window.setTimeout(() => setSavedVisible(false), 1800);
  }

  function jumpTo(id: string) {
    setActiveSection(id);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const translationReady = translationAvailable || serverTranslationAvailable;

  return <section className="page-content vx vx-settings settings-page">
    <header className="vx-header">
      <div className="vx-header-copy">
        <span className="vx-eyebrow">Preferences</span>
        <h2 className="vx-title">App Settings</h2>
        <p className="vx-subtitle">Personalize Ask Revantage for comfort, voice, language, and accessibility.</p>
      </div>
      <div className="vx-header-meta">
        <span className={`vx-pill ${savedVisible ? "is-success" : "is-neutral"}`} role="status" aria-live="polite"><span className="vx-dot" aria-hidden="true"/>{savedVisible ? "Saved" : "Saved automatically"}</span>
      </div>
    </header>

    <div className="vx-settings-layout">
      <nav className="vx-subnav" aria-label="Settings sections">
        {sections.map((section) => <a key={section.id} href={`#${section.id}`} className={activeSection === section.id ? "is-active" : ""} aria-current={activeSection === section.id ? "true" : undefined} onClick={(event) => { event.preventDefault(); jumpTo(section.id); }}>{section.label}</a>)}
      </nav>

      <div className="vx-settings-stack">
        <SettingsCard id="appearance" icon={preferences.theme === "dark" ? <MoonIcon size={16}/> : <SunIcon size={16}/>} title="Appearance" description="Choose how Ask Revantage looks on this device." footer={<span>Your choice is stored in this browser only.</span>}>
          <div className="vx-theme-picker" role="group" aria-label="Appearance">
            {(["light", "dark"] as const).map((theme) => <button key={theme} type="button" className={`vx-theme-option ${preferences.theme === theme ? "is-active" : ""}`} aria-pressed={preferences.theme === theme} onClick={() => update({ theme })}>
              <span className={`vx-theme-preview is-${theme}`} aria-hidden="true"><span className="vx-preview-sidebar"/><span className="vx-preview-main"><span/><span/><span/></span></span>
              <span className="vx-theme-label">{theme === "light" ? <SunIcon size={14}/> : <MoonIcon size={14}/>}{theme === "light" ? "Light" : "Dark"}{preferences.theme === theme && <CheckIcon size={14} className="vx-theme-check"/>}</span>
            </button>)}
          </div>
        </SettingsCard>

        <SettingsCard id="readability" icon={<span className="vx-glyph">Aa</span>} title="Display &amp; readability" description="Adjust the interface without changing content." footer={<span>Text size scales every page, including chat answers.</span>}>
          <div className="vx-field-block">
            <span className="vx-field-label" id="text-size-label">Text size</span>
            <div className="vx-segmented" role="group" aria-labelledby="text-size-label">
              {textSizes.map((size) => <button key={size.value} type="button" className={preferences.textSize === size.value ? "is-active" : ""} aria-pressed={preferences.textSize === size.value} onClick={() => update({ textSize: size.value })}><span className={`vx-size-sample is-${size.value}`} aria-hidden="true">{size.sample}</span>{size.label}</button>)}
            </div>
          </div>
          <div className="vx-rows">
            <SwitchRow title="High contrast" description="Strengthens borders and secondary text for easier scanning." checked={preferences.highContrast} onChange={(value) => update({ highContrast: value })}/>
            <SwitchRow title="Dyslexia-friendly font" description="Switches to a hyperlegible typeface with wider spacing." checked={preferences.dyslexiaFont} onChange={(value) => update({ dyslexiaFont: value })}/>
          </div>
        </SettingsCard>

        <SettingsCard id="screen-reader" icon={<SpeakerIcon size={16}/>} title="Screen reader support" description="Make answers and processing states easier to follow.">
          <div className="vx-rows">
            <SwitchRow title="Automatically read answers aloud" description="Uses your browser's speech voice when a new answer arrives." checked={preferences.readAnswersAloud} onChange={(value) => update({ readAnswersAloud: value })}/>
            <SwitchRow title="Announce processing status" description="Screen readers hear progress such as “Translating your question”." checked={preferences.announceProcessing} onChange={(value) => update({ announceProcessing: value })}/>
          </div>
        </SettingsCard>

        <SettingsCard id="voice" icon={<MicIcon size={16}/>} title="Voice input" description="Use the microphone button or hold a shortcut key while speaking." footer={<span>Browser speech recognition is used when supported. A text-input fallback is always available.</span>}>
          <div className="vx-shortcut voice-shortcut"><span>Push to talk</span><span className="vx-kbd-group">Hold <kbd>V</kbd></span></div>
        </SettingsCard>

        <SettingsCard id="language" icon={<span className="vx-glyph">文</span>} title="Language" description="Translate questions and responses in the browser." footer={<span className={`vx-inline-status translation-status ${translationReady ? "is-ready" : ""}`}><span className={`vx-dot ${translationReady ? "is-success" : "is-neutral"}`} aria-hidden="true"/>{translationAvailable ? "Private browser translation is available." : serverTranslationAvailable ? "Production server translation fallback is available." : "English always works. Other languages require a supported browser language pack; a production server fallback can be configured later."}</span>}>
          <div className="vx-field-block">
            <label className="vx-field-label" htmlFor="preferred-language">Preferred language</label>
            <div className="vx-select"><select id="preferred-language" value={preferences.language} onChange={(event) => update({ language: event.target.value as AppLanguage })}>{languageOptions.map((language) => <option value={language.value} key={language.value}>{language.label}</option>)}</select></div>
          </div>
        </SettingsCard>

        <section className="vx-note accessibility-audit" id="audit" aria-labelledby="audit-title">
          <span className="vx-icon-tile" aria-hidden="true">♿</span>
          <div>
            <strong id="audit-title">Accessibility audit</strong>
            <p>WCAG 2.2 AA-oriented fixes are built in. The package includes a manual audit matrix and requires NVDA, JAWS, VoiceOver, keyboard-only, zoom, and automated axe validation before production approval.</p>
            <ul className="vx-tags" aria-label="Included accessibility fixes">
              {["Skip link", "Visible focus", "Semantic landmarks", "44px targets", "Status announcements", "Reduced motion", "Contrast", "Scalable text", "Voice alternatives", "Read-aloud controls"].map((item) => <li key={item}><CheckIcon size={12}/>{item}</li>)}
            </ul>
          </div>
        </section>
      </div>
    </div>
  </section>;
}
