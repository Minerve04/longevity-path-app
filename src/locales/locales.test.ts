import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import i18n, { LANGUAGE_KEY, createI18n, languageOf, setLanguage } from "@/i18n";
import fr from "@/locales/fr.json";
import en from "@/locales/en.json";
import de from "@/locales/de.json";
import es from "@/locales/es.json";
import { DEFAULT_REMINDERS, isDefaultReminder, reminderTitle, storedReminderTitle } from "@/lib/reminders";
import { getDefaultPhrase, getPhrase, saveBouclierSettings } from "@/lib/cravings";
import { loadElementLabels, setElementLabel } from "@/lib/elements";

type Tree = { [key: string]: string | Tree };

const flatten = (tree: Tree, prefix = ""): Record<string, string> =>
  Object.entries(tree).reduce<Record<string, string>>((all, [key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return typeof value === "string" ? { ...all, [path]: value } : { ...all, ...flatten(value, path) };
  }, {});

const files: Record<string, Record<string, string>> = {
  fr: flatten(fr),
  en: flatten(en),
  de: flatten(de),
  es: flatten(es),
};
const reference = Object.keys(files.fr).sort();
const placeholders = (text: string) => (text.match(/\{\{\w+\}\}/g) ?? []).sort();

describe("fichiers de traduction", () => {
  it.each(["en", "de", "es"])("%s a exactement les mêmes clés que le français", (lang) => {
    expect(Object.keys(files[lang]).sort()).toEqual(reference);
  });

  it.each(["fr", "en", "de", "es"])("%s n'a aucun texte vide", (lang) => {
    const empty = Object.entries(files[lang]).filter(([, text]) => !text.trim());
    expect(empty).toEqual([]);
  });

  it.each(["en", "de", "es"])("%s utilise les mêmes variables que le français", (lang) => {
    const different = reference.filter(
      (key) => placeholders(files[lang][key]).join() !== placeholders(files.fr[key]).join()
    );
    expect(different).toEqual([]);
  });
});

describe("choix de la langue", () => {
  const detect = (languages: string[]) => {
    vi.spyOn(window.navigator, "languages", "get").mockReturnValue(languages);
    vi.spyOn(window.navigator, "language", "get").mockReturnValue(languages[0]);
    return languageOf(createI18n());
  };

  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it("suit la langue du téléphone, variantes régionales comprises", () => {
    expect(detect(["fr-CA"])).toBe("fr");
    expect(detect(["en-GB"])).toBe("en");
    expect(detect(["de-CH"])).toBe("de");
    expect(detect(["es-MX"])).toBe("es");
  });

  it("passe en anglais pour toute autre langue", () => {
    expect(detect(["pt-BR"])).toBe("en");
    expect(detect(["ja"])).toBe("en");
  });

  it("donne la priorité au choix manuel enregistré", () => {
    localStorage.setItem(LANGUAGE_KEY, "de");
    expect(detect(["fr-FR"])).toBe("de");
  });

  it("n'enregistre rien tant que l'utilisateur n'a pas choisi", () => {
    detect(["es-ES"]);
    expect(localStorage.getItem(LANGUAGE_KEY)).toBeNull();
  });
});

describe("changement de langue", () => {
  beforeEach(() => localStorage.clear());
  afterEach(async () => {
    await i18n.changeLanguage("fr");
  });

  it("s'applique tout de suite, est enregistré et met à jour <html lang>", () => {
    setLanguage("de");
    expect(localStorage.getItem(LANGUAGE_KEY)).toBe("de");
    expect(i18n.t("nav.today")).toBe("Heute");
    expect(document.documentElement.lang).toBe("de");
  });

  it("accorde les pluriels dans les 4 langues", () => {
    const days = (lng: string, count: number) => i18n.t("common.days", { lng, count });
    expect([days("fr", 1), days("fr", 5)]).toEqual(["1 jour", "5 jours"]);
    expect([days("en", 1), days("en", 5)]).toEqual(["1 day", "5 days"]);
    expect([days("de", 1), days("de", 5)]).toEqual(["1 Tag", "5 Tage"]);
    expect([days("es", 1), days("es", 5)]).toEqual(["1 día", "5 días"]);
  });

  it("traduit les éléments par défaut mais garde un nom choisi par l'utilisateur", () => {
    setElementLabel("abs", "Gainage");
    setLanguage("en");
    expect(loadElementLabels().pushups).toBe("Push-ups");
    expect(loadElementLabels().abs).toBe("Gainage");
  });

  it("traduit la phrase par défaut du Bouclier mais garde celle de l'utilisateur", () => {
    setLanguage("es");
    expect(getPhrase()).toBe("Este antojo pasará. Aguanta 10 minutos.");
    expect(getPhrase()).toBe(getDefaultPhrase());
    saveBouclierSettings({ phrase: "Je tiens bon.", plan: "" });
    expect(getPhrase()).toBe("Je tiens bon.");
  });

  it("le titre d'un rappel par défaut suit la langue tant qu'il n'est pas modifié", () => {
    const morning = DEFAULT_REMINDERS[0];
    setLanguage("de");
    expect(reminderTitle(morning)).toBe("Supplemente am Morgen");
    // Enregistré sans le modifier : il continue de suivre la langue
    const kept = { ...morning, title: storedReminderTitle(morning.id, "Supplemente am Morgen") };
    setLanguage("en");
    expect(reminderTitle(kept)).toBe("Morning supplements");
    // Modifié : affiché tel que saisi, dans toutes les langues
    const edited = { ...morning, title: storedReminderTitle(morning.id, "Mes gélules") };
    expect(isDefaultReminder(edited)).toBe(false);
    expect(reminderTitle(edited)).toBe("Mes gélules");
  });
});
