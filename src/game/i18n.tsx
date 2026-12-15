import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  isLocale,
  isRtlLocale,
  languageNames,
  locales,
  translations,
  type GameContent,
  type Locale,
  type UiKey,
} from "./i18n/index";

const STORAGE_KEY = "eternal-tower-locale";
type MessageValues = Record<string, string | number>;
type Translate = (key: UiKey, values?: MessageValues) => string;

type I18nValue = {
  locale: Locale;
  dir: "ltr" | "rtl";
  content: GameContent;
  setLocale: (locale: Locale) => void;
  t: Translate;
  formatNumber: (value: number) => string;
};

const I18nContext = createContext<I18nValue | null>(null);

export function detectLocale(preferred: readonly string[]): Locale | null {
  for (const language of preferred) {
    const normalized = language.toLowerCase();
    if (normalized.startsWith("pt")) return "pt-BR";
    if (normalized.startsWith("zh")) return "zh-CN";
    const base = normalized.split("-")[0] ?? "";
    if (isLocale(base)) return base;
  }
  return null;
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("pt-BR");

  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(STORAGE_KEY);
    } catch {
      // A blocked preference store must not prevent the game from starting.
    }
    const detected = isLocale(saved) ? saved : detectLocale(navigator.languages);
    if (detected) setLocaleState(detected);
  }, []);

  useEffect(() => {
    const translation = translations[locale];
    document.documentElement.lang = locale;
    document.documentElement.dir = isRtlLocale(locale) ? "rtl" : "ltr";
    document.title = translation.ui.metaTitle;
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute("content", translation.ui.metaDescription);
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // The selected language still works for the current session.
    }
  }, []);

  const value = useMemo<I18nValue>(() => {
    const translation = translations[locale];
    const t: Translate = (key, values = {}) =>
      Object.entries(values).reduce(
        (text, [name, replacement]) => text.replaceAll(`{${name}}`, String(replacement)),
        translation.ui[key],
      );
    return {
      locale,
      dir: isRtlLocale(locale) ? "rtl" : "ltr",
      content: translation.content,
      setLocale,
      t,
      formatNumber: (value: number) =>
        new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(value),
    };
  }, [locale, setLocale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const value = useContext(I18nContext);
  if (!value) throw new Error("useI18n must be used inside I18nProvider");
  return value;
}

export { languageNames, locales };
export type { Locale };
