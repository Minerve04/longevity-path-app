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
