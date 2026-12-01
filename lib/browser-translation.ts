import type { AppLanguage } from "@/lib/preferences";

type TranslatorInstance = { translate(input: string): Promise<string>; destroy?: () => void };
type TranslatorFactory = {
  availability?(options: { sourceLanguage: string; targetLanguage: string }): Promise<string>;
  create(options: { sourceLanguage: string; targetLanguage: string; monitor?: (monitor: EventTarget) => void }): Promise<TranslatorInstance>;
};

declare global {
  interface Window {
    Translator?: TranslatorFactory;
    ai?: { translator?: TranslatorFactory };
  }
}

export class BrowserTranslationUnavailableError extends Error {
  constructor() {
    super("Browser translation is not available in this browser. The English text was used instead.");
    this.name = "BrowserTranslationUnavailableError";
  }
}

const cache = new Map<string, Promise<TranslatorInstance>>();

function languageCode(language: AppLanguage) {
  return language === "zh" ? "zh" : language;
}

function translatorFactory() {
  if (typeof window === "undefined") return undefined;
  return window.Translator || window.ai?.translator;
}

async function getTranslator(sourceLanguage: AppLanguage, targetLanguage: AppLanguage) {
  const source = languageCode(sourceLanguage);
  const target = languageCode(targetLanguage);
  const key = `${source}:${target}`;
  const factory = translatorFactory();
  if (!factory) throw new BrowserTranslationUnavailableError();
  if (!cache.has(key)) {
    cache.set(key, (async () => {
      const availability = await factory.availability?.({ sourceLanguage: source, targetLanguage: target });
      if (availability === "unavailable" || availability === "no") throw new BrowserTranslationUnavailableError();
      return factory.create({ sourceLanguage: source, targetLanguage: target });
    })());
  }
  try {
    return await cache.get(key)!;
  } catch (error) {
    cache.delete(key);
    throw error;
  }
}

export function browserTranslationSupported() {
  return Boolean(translatorFactory());
}

export async function translateText(text: string, sourceLanguage: AppLanguage, targetLanguage: AppLanguage) {
  if (!text.trim() || sourceLanguage === targetLanguage) return text;
  const translator = await getTranslator(sourceLanguage, targetLanguage);
  return translator.translate(text);
}
