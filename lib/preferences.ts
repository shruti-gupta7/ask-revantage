export type AppLanguage = "en" | "fr" | "hi" | "de" | "ja" | "zh";
export type TextSize = "default" | "large" | "xlarge";

export type AppPreferences = {
  theme: "light" | "dark";
  textSize: TextSize;
  highContrast: boolean;
  dyslexiaFont: boolean;
  readAnswersAloud: boolean;
  announceProcessing: boolean;
  language: AppLanguage;
};

export const PREFERENCES_KEY = "ask-revantage-preferences-v2";
export const PREFERENCES_EVENT = "ask-revantage-preferences";

export const languageOptions: Array<{ value: AppLanguage; label: string; locale: string }> = [
  { value: "en", label: "English", locale: "en-IN" },
  { value: "fr", label: "French", locale: "fr-FR" },
  { value: "hi", label: "Hindi", locale: "hi-IN" },
  { value: "de", label: "German", locale: "de-DE" },
  { value: "ja", label: "Japanese", locale: "ja-JP" },
  { value: "zh", label: "Mandarin", locale: "zh-CN" },
];

export const defaultPreferences: AppPreferences = {
  theme: "light",
  textSize: "default",
  highContrast: false,
  dyslexiaFont: false,
  readAnswersAloud: false,
  announceProcessing: true,
  language: "en",
};

export function readPreferences(): AppPreferences {
  if (typeof window === "undefined") return defaultPreferences;
  try {
    const parsed = JSON.parse(localStorage.getItem(PREFERENCES_KEY) || "{}") as Partial<AppPreferences>;
    const legacyTheme = localStorage.getItem("ask-revantage-theme");
    return {
      ...defaultPreferences,
      ...parsed,
      theme: parsed.theme || (legacyTheme === "dark" ? "dark" : "light"),
    };
  } catch {
    return defaultPreferences;
  }
}

export function applyPreferences(preferences: AppPreferences) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.dataset.theme = preferences.theme;
  root.dataset.textSize = preferences.textSize;
  root.dataset.highContrast = String(preferences.highContrast);
  root.dataset.dyslexiaFont = String(preferences.dyslexiaFont);
  root.lang = preferences.language;
}

export function savePreferences(preferences: AppPreferences) {
  localStorage.setItem(PREFERENCES_KEY, JSON.stringify(preferences));
  localStorage.setItem("ask-revantage-theme", preferences.theme);
  applyPreferences(preferences);
  window.dispatchEvent(new CustomEvent<AppPreferences>(PREFERENCES_EVENT, { detail: preferences }));
}

export function localeFor(language: AppLanguage) {
  return languageOptions.find((item) => item.value === language)?.locale || "en-IN";
}
