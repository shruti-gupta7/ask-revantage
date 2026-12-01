export const LANGUAGE_OPTIONS = [
  { locale: "en-US", code: "en", label: "English" },
  { locale: "hi-IN", code: "hi", label: "हिन्दी (Hindi)" },
  { locale: "fr-FR", code: "fr", label: "Français" },
  { locale: "de-DE", code: "de", label: "Deutsch" },
  { locale: "ja-JP", code: "ja", label: "日本語" },
  { locale: "zh-CN", code: "zh-Hans", label: "中文 (Mandarin)" },
] as const;
export function translatorCode(locale:string){return LANGUAGE_OPTIONS.find(x=>x.locale===locale)?.code || "en"}
