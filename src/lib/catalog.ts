// Suggestions proposées quand on ajoute un exercice ou un élément de nutrition.
// Les noms viennent des traductions : un élément ajouté depuis le catalogue garde
// son nom dans la langue active tant qu'on ne le renomme pas.
import i18n, { LANGUAGES } from "@/i18n";

export type CatalogGroup = "exercise" | "supplement";
export type CatalogCategory = "strength" | "cardio" | "mobility" | "sport" | "habits" | "supplements";

export interface CatalogItem {
  key: string;
  group: CatalogGroup;
  category: CatalogCategory;
  /** Objectif par jour : l'élément devient un compteur. */
  goal?: number;
}

const items = (group: CatalogGroup, category: CatalogCategory, list: (string | [string, number])[]) =>
  list.map((entry): CatalogItem => {
    const [key, goal] = Array.isArray(entry) ? entry : [entry, undefined];
    return { key, group, category, ...(goal ? { goal } : {}) };
  });

export const CATALOG: CatalogItem[] = [
  ...items("exercise", "strength", ["plank", ["lunges", 50], ["burpees", 30], ["pullups", 20], ["dips", 30], ["gluteBridge", 50], ["mountainClimbers", 50], ["calfRaises", 50], ["jumpingJacks", 50], "weights"]),
  ...items("exercise", "cardio", ["walk", ["steps", 8000], ["jumpRope", 200], "swim", "rowing", "hike", "stairs", "elliptical"]),
  ...items("exercise", "mobility", ["stretching", "yoga", "pilates", "mobility"]),
  ...items("exercise", "sport", ["racket", "team", "dance", "combat", "climbing"]),
  ...items("supplement", "habits", [["water", 8], ["fruitsVeg", 5], "noAddedSugar", "noSnacking", "homemade", "breakfast", "protein", "noAlcohol", "noSoda", "fish", "wholeGrains"]),
  ...items("supplement", "supplements", ["vitaminD", "magnesium", "omega3", "multivitamin", "vitaminC", "zinc", "probiotics", "creatine", "proteinShake", "collagen"]),
];

export const CATEGORY_ORDER: Record<CatalogGroup, CatalogCategory[]> = {
  exercise: ["strength", "cardio", "mobility", "sport"],
  supplement: ["habits", "supplements"],
};

export const catalogLabel = (key: string, lng?: string): string =>
  i18n.t(`catalog.items.${key}`, lng ? { lng } : undefined);

/** Minuscules, sans accents ni espaces superflus : « Étirements » ≈ « etirements ». */
export const normalize = (text: string | null | undefined): string =>
  String(text ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();

/** Élément du catalogue dont le nom, dans l'une des quatre langues, est exactement celui-ci. */
export const findCatalogItem = (label: string | null | undefined): CatalogItem | undefined => {
  const wanted = normalize(label);
  if (!wanted) return undefined;
  return CATALOG.find((item) => LANGUAGES.some((l) => normalize(catalogLabel(item.key, l.code)) === wanted));
};

/** Nom à afficher : traduit pour un élément du catalogue jamais renommé, sinon tel quel. */
export const displayItemLabel = (label: string | null | undefined): string => {
  if (typeof label !== "string") return "";
  const item = findCatalogItem(label);
  return item ? catalogLabel(item.key) : label;
};

/** Suggestions d'un groupe qui contiennent la recherche (dans la langue active). */
export const searchCatalog = (group: CatalogGroup, query: string): CatalogItem[] => {
  const wanted = normalize(query);
  return CATALOG.filter(
    (item) => item.group === group && (!wanted || normalize(catalogLabel(item.key)).includes(wanted)),
  );
};
