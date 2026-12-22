// Éléments par défaut (sport + compléments) que l'on peut masquer depuis Paramètres.
// Masquer un élément ne supprime aucune donnée : il n'est simplement plus affiché
// ni compté dans le pourcentage du jour.

const HIDDEN_KEY = "hero-hidden-elements";

export type ElementId =
  | "pushups"
  | "abs"
  | "squats"
  | "footing"
  | "bike"
  | "codLiverOil"
  | "pumpkinOil"
  | "garlicCapsule"
  | "antioxidantTea";

export interface DefaultElement {
  id: ElementId;
  label: string;
  group: "sport" | "supplement";
}

export const DEFAULT_ELEMENTS: DefaultElement[] = [
  { id: "pushups", label: "Pompes", group: "sport" },
  { id: "abs", label: "Abdos", group: "sport" },
  { id: "squats", label: "Squats", group: "sport" },
  { id: "footing", label: "Footing", group: "sport" },
  { id: "bike", label: "Vélo", group: "sport" },
  { id: "codLiverOil", label: "Huile de foie de morue", group: "supplement" },
  { id: "pumpkinOil", label: "Huile de courge", group: "supplement" },
  { id: "garlicCapsule", label: "Gélule d'ail", group: "supplement" },
  { id: "antioxidantTea", label: "Tisane antioxydante", group: "supplement" },
];

const KNOWN = new Set<string>(DEFAULT_ELEMENTS.map((e) => e.id));

export const loadHiddenElements = (): ElementId[] => {
  try {
    const parsed = JSON.parse(localStorage.getItem(HIDDEN_KEY) ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is ElementId => typeof id === "string" && KNOWN.has(id));
  } catch {
    return [];
  }
};

export const setElementHidden = (id: ElementId, hidden: boolean): ElementId[] => {
  const current = loadHiddenElements().filter((e) => e !== id);
  const next = hidden ? [...current, id] : current;
  localStorage.setItem(HIDDEN_KEY, JSON.stringify(next));
  return next;
};

// Noms personnalisés des éléments par défaut (l'identifiant et l'historique ne changent pas).
const LABELS_KEY = "hero-element-labels";
export const MAX_LABEL_LENGTH = 40;

export type ElementLabels = Record<ElementId, string>;

const defaultLabels = (): ElementLabels =>
  Object.fromEntries(DEFAULT_ELEMENTS.map((e) => [e.id, e.label])) as ElementLabels;

const readCustomLabels = (): Partial<ElementLabels> => {
  try {
    const parsed = JSON.parse(localStorage.getItem(LABELS_KEY) ?? "{}");
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const result: Partial<ElementLabels> = {};
    Object.entries(parsed).forEach(([id, label]) => {
      if (KNOWN.has(id) && typeof label === "string" && label.trim()) {
        result[id as ElementId] = label.trim().slice(0, MAX_LABEL_LENGTH);
      }
    });
    return result;
  } catch {
    return {};
  }
};

/** Nom affiché de chaque élément par défaut : le nom choisi, sinon le nom d'origine. */
export const loadElementLabels = (): ElementLabels => ({
  ...defaultLabels(),
  ...readCustomLabels(),
});

/** Renomme un élément par défaut. Un nom vide ou identique à l'origine rétablit le nom d'origine. */
export const setElementLabel = (id: ElementId, label: string): ElementLabels => {
  const custom = readCustomLabels();
  const clean = label.trim().slice(0, MAX_LABEL_LENGTH);
  if (!clean || clean === defaultLabels()[id]) delete custom[id];
  else custom[id] = clean;
  localStorage.setItem(LABELS_KEY, JSON.stringify(custom));
  return loadElementLabels();
};
