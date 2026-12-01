"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";

export type UiLanguage = "en-US" | "hi-IN" | "fr-FR" | "de-DE" | "ja-JP" | "zh-CN";
export type TextScale = "default" | "large" | "xlarge";

type Settings = {
  dark: boolean; setDark: (value: boolean) => void;
  contrast: boolean; setContrast: (value: boolean) => void;
  dyslexia: boolean; setDyslexia: (value: boolean) => void;
  textScale: TextScale; setTextScale: (value: TextScale) => void;
  readAloud: boolean; setReadAloud: (value: boolean) => void;
  announceWaiting: boolean; setAnnounceWaiting: (value: boolean) => void;
  voiceHotkey: string; setVoiceHotkey: (value: string) => void;
  language: UiLanguage; setLanguage: (value: UiLanguage) => void;
};

const Ctx = createContext<Settings | null>(null);
const KEY = "ask-revantage-accessibility-v1";

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [dark, setDark] = useState(false);
  const [contrast, setContrast] = useState(false);
  const [dyslexia, setDyslexia] = useState(false);
  const [textScale, setTextScale] = useState<TextScale>("default");
  const [readAloud, setReadAloud] = useState(false);
  const [announceWaiting, setAnnounceWaiting] = useState(true);
  const [voiceHotkey, setVoiceHotkey] = useState("V");
  const [language, setLanguage] = useState<UiLanguage>("en-US");

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || "{}");
      setDark(Boolean(saved.dark ?? (localStorage.getItem("ask-revantage-theme") === "dark")));
      setContrast(Boolean(saved.contrast)); setDyslexia(Boolean(saved.dyslexia));
      if (["default","large","xlarge"].includes(saved.textScale)) setTextScale(saved.textScale);
      setReadAloud(Boolean(saved.readAloud)); setAnnounceWaiting(saved.announceWaiting !== false);
      if (typeof saved.voiceHotkey === "string" && saved.voiceHotkey) setVoiceHotkey(saved.voiceHotkey.slice(0,1).toUpperCase());
      if (["en-US","hi-IN","fr-FR","de-DE","ja-JP","zh-CN"].includes(saved.language)) setLanguage(saved.language);
    } catch {}
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    document.documentElement.dataset.contrast = contrast ? "high" : "normal";
    document.documentElement.dataset.dyslexia = dyslexia ? "on" : "off";
    document.documentElement.dataset.textScale = textScale;
    document.documentElement.lang = language.split("-")[0];
    localStorage.setItem("ask-revantage-theme", dark ? "dark" : "light");
    localStorage.setItem(KEY, JSON.stringify({ dark, contrast, dyslexia, textScale, readAloud, announceWaiting, voiceHotkey, language }));
  }, [dark, contrast, dyslexia, textScale, readAloud, announceWaiting, voiceHotkey, language]);

  const value = useMemo(() => ({ dark,setDark,contrast,setContrast,dyslexia,setDyslexia,textScale,setTextScale,readAloud,setReadAloud,announceWaiting,setAnnounceWaiting,voiceHotkey,setVoiceHotkey,language,setLanguage }), [dark,contrast,dyslexia,textScale,readAloud,announceWaiting,voiceHotkey,language]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSettings() {
  const value = useContext(Ctx);
  if (!value) throw new Error("useSettings must be used within SettingsProvider");
  return value;
}
