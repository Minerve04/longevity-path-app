import i18n from "@/i18n";

export interface Cure {
  id: string;
  name: string;
  description: string;
  duration: number;
  tasks: string[];
  icon: "ginger" | "turmeric" | "propolis" | "rhodiola" | "chana" | "reishi" | "custom";
  isCustom?: boolean;
}

const DEFAULT_CURE_DEFS: Pick<Cure, "id" | "duration" | "icon">[] = [
  { id: "gingembre", duration: 21, icon: "ginger" },
  { id: "curcuma", duration: 21, icon: "turmeric" },
  { id: "propolis", duration: 14, icon: "propolis" },
  { id: "rhodiola", duration: 30, icon: "rhodiola" },
  { id: "chana", duration: 30, icon: "chana" },
  { id: "reishi", duration: 30, icon: "reishi" },
];

/** Cures prédéfinies, dans la langue active. */
export const getDefaultCures = (): Cure[] =>
  DEFAULT_CURE_DEFS.map((def) => ({
    ...def,
    name: i18n.t(`cures.${def.id}.name`),
    description: i18n.t(`cures.${def.id}.description`),
    tasks: [i18n.t(`cures.${def.id}.task`)],
  }));

/**
 * Libellé affiché d'une tâche de cure : traduit pour une cure prédéfinie
 * (le texte enregistré date du jour de l'activation), tel quel pour une cure perso.
 */
export const cureTaskLabel = (
  cureId: string | null | undefined,
  task: { id: string; label: string }
): string =>
  DEFAULT_CURE_DEFS.some((def) => def.id === cureId) && task.id === "cure-0"
    ? i18n.t(`cures.${cureId}.task`)
    : task.label;

const CUSTOM_CURES_KEY = "longevity-custom-cures";

export const loadCustomCures = (): Cure[] => {
  try {
    const saved = localStorage.getItem(CUSTOM_CURES_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
};

export const saveCustomCures = (cures: Cure[]) => {
  localStorage.setItem(CUSTOM_CURES_KEY, JSON.stringify(cures));
};

export const getAllCures = (): Cure[] => {
  return [...getDefaultCures(), ...loadCustomCures()];
};
