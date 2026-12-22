// Langues de l'appli : français (référence), anglais, allemand, espagnol.
import i18next, { type i18n as I18n } from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import fr from "@/locales/fr.json";
import en from "@/locales/en.json";
import de from "@/locales/de.json";
import es from "@/locales/es.json";

/** Choix manuel de la langue (absent tant que l'utilisateur n'a rien choisi). */
export const LANGUAGE_KEY = "ulysse-language";

export const LANGUAGES = [
  { code: "fr", label: "Français" },
  { code: "en", label: "English" },
  { code: "de", label: "Deutsch" },
  { code: "es", label: "Español" },
] as const;

export type Language = (typeof LANGUAGES)[number]["code"];

const CODES = LANGUAGES.map((l) => l.code);
const FALLBACK: Language = "en";

// À passer à true quand tous les écrans seront traduits : d'ici là, l'appli reste
// en français pour ne pas mélanger les langues à l'écran.
const ALL_SCREENS_TRANSLATED = false;

/**
 * Nouvelle instance configurée. Langue retenue : 1) le choix enregistré,
 * 2) la langue du téléphone ou du navigateur (fr-CA → fr, de-CH → de…),
 * 3) l'anglais pour toute autre langue.
 */
export const createI18n = (): I18n => {
  const instance = i18next.createInstance();
  instance.use(LanguageDetector).init({
    resources: {
      fr: { translation: fr },
      en: { translation: en },
      de: { translation: de },
      es: { translation: es },
    },
    supportedLngs: CODES,
    nonExplicitSupportedLngs: true,
    load: "languageOnly",
    lng: ALL_SCREENS_TRANSLATED ? undefined : "fr",
    fallbackLng: FALLBACK,
    detection: {
      order: ["localStorage", "navigator"],
      lookupLocalStorage: LANGUAGE_KEY,
      // Seul un choix manuel est enregistré (voir setLanguage)
      caches: [],
    },
    interpolation: { escapeValue: false },
    initAsync: false,
  });
  return instance;
};

const i18n = createI18n();
initReactI18next.init(i18n);

/** Langue réellement affichée. */
export const languageOf = (instance: I18n): Language => {
  const resolved = (instance.resolvedLanguage ?? instance.language ?? FALLBACK).split("-")[0];
  return (CODES as string[]).includes(resolved) ? (resolved as Language) : FALLBACK;
};

export const getLanguage = (): Language => languageOf(i18n);

/** Choix manuel : enregistré et appliqué tout de suite, sans rechargement. */
export const setLanguage = (language: Language): void => {
  try {
    localStorage.setItem(LANGUAGE_KEY, language);
  } catch {
    // stockage indisponible : la langue change quand même pour cette visite
  }
  void i18n.changeLanguage(language);
};

const syncHtmlLang = () => {
  if (typeof document !== "undefined") document.documentElement.lang = getLanguage();
};
syncHtmlLang();
i18n.on("languageChanged", syncHtmlLang);

export default i18n;
