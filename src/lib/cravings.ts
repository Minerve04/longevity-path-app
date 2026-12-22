// Bouclier : envies (chocolat / sucre). Tout est local (localStorage),
// et n'a aucun lien avec l'historique, la série ou les badges.

const CRAVINGS_KEY = "hero-cravings";
const SESSION_KEY = "hero-bouclier-session";
const SETTINGS_KEY = "hero-bouclier-settings";

export type CravingTrigger = "faim" | "stress" | "ennui" | "fatigue" | "habitude" | "autre";
export type CravingMission = "marche" | "respiration" | "eau" | "appel";
export type CravingOutcome = "passed" | "snack" | "ate";

export interface Craving {
  id: string;
  startedAt: string; // ISO
  trigger: CravingTrigger;
  mission: CravingMission | null;
  outcome: CravingOutcome;
  extensions: number;
}

export const TRIGGERS: { id: CravingTrigger; label: string; emoji: string }[] = [
  { id: "faim", label: "Faim", emoji: "🍽️" },
  { id: "stress", label: "Stress", emoji: "🌪️" },
  { id: "ennui", label: "Ennui", emoji: "💭" },
  { id: "fatigue", label: "Fatigue", emoji: "😴" },
  { id: "habitude", label: "Habitude", emoji: "🔁" },
  { id: "autre", label: "Autre", emoji: "✨" },
];

export const MISSIONS: {
  id: CravingMission;
  label: string;
  hint: string;
  recommended?: boolean;
}[] = [
  { id: "marche", label: "Marche rapide", hint: "Dehors ou dans le couloir, d'un bon pas", recommended: true },
  { id: "respiration", label: "Respiration", hint: "Inspire 4 secondes, expire 6 secondes" },
  { id: "eau", label: "Verre d'eau", hint: "Un grand verre, à petites gorgées" },
  { id: "appel", label: "Appeler un proche", hint: "Quelques minutes pour penser à autre chose" },
];

const TRIGGER_IDS = TRIGGERS.map((t) => t.id);
const MISSION_IDS = MISSIONS.map((m) => m.id);
const OUTCOMES: CravingOutcome[] = ["passed", "snack", "ate"];

const readJson = (key: string): unknown => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const isObject = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);

const isValidDate = (v: unknown): v is string =>
  typeof v === "string" && !Number.isNaN(new Date(v).getTime());

const toCount = (v: unknown): number =>
  typeof v === "number" && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;

// ---------- Envies enregistrées ----------

/** Lecture tolérante : ignore tout ce qui est illisible ou incomplet. */
export const loadCravings = (): Craving[] => {
  const parsed = readJson(CRAVINGS_KEY);
  if (!Array.isArray(parsed)) return [];
  const cravings: Craving[] = [];
  parsed.forEach((item) => {
    if (!isObject(item)) return;
    if (typeof item.id !== "string" || !isValidDate(item.startedAt)) return;
    if (!TRIGGER_IDS.includes(item.trigger as CravingTrigger)) return;
    if (!OUTCOMES.includes(item.outcome as CravingOutcome)) return;
    cravings.push({
      id: item.id,
      startedAt: item.startedAt,
      trigger: item.trigger as CravingTrigger,
      mission: MISSION_IDS.includes(item.mission as CravingMission)
        ? (item.mission as CravingMission)
        : null,
      outcome: item.outcome as CravingOutcome,
      extensions: toCount(item.extensions),
    });
  });
  return cravings;
};

const newId = (): string =>
  typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

export const recordCraving = (entry: Omit<Craving, "id">): Craving => {
  const craving: Craving = { id: newId(), ...entry };
  try {
    localStorage.setItem(CRAVINGS_KEY, JSON.stringify([...loadCravings(), craving]));
  } catch {
    // Stockage indisponible : on n'interrompt pas le parcours
  }
  return craving;
};

// ---------- Parcours en cours ----------

export type BouclierStep = "stop" | "trigger" | "hunger" | "mission" | "timer" | "check";

export interface BouclierSession {
  startedAt: string; // ISO
  step: BouclierStep;
  trigger: CravingTrigger | null;
  mission: CravingMission | null;
  /** Horodatage (ms) de fin du minuteur : seule source de vérité du temps restant. */
  endsAt: number | null;
  extensions: number;
}

const STEPS: BouclierStep[] = ["stop", "trigger", "hunger", "mission", "timer", "check"];

export const TIMER_MS = 10 * 60 * 1000;
/** Au-delà, un parcours abandonné n'est plus repris. */
export const SESSION_MAX_AGE_MS = 3 * 60 * 60 * 1000;

export const newSession = (now: number = Date.now()): BouclierSession => ({
  startedAt: new Date(now).toISOString(),
  step: "stop",
  trigger: null,
  mission: null,
  endsAt: null,
  extensions: 0,
});

export const saveSession = (session: BouclierSession): void => {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // ignoré
  }
};

export const clearSession = (): void => {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // ignoré
  }
};

export const loadSession = (now: number = Date.now()): BouclierSession | null => {
  const parsed = readJson(SESSION_KEY);
  if (!isObject(parsed) || !isValidDate(parsed.startedAt)) return null;
  if (!STEPS.includes(parsed.step as BouclierStep)) return null;
  if (now - new Date(parsed.startedAt).getTime() > SESSION_MAX_AGE_MS) return null;

  const endsAt =
    typeof parsed.endsAt === "number" && Number.isFinite(parsed.endsAt) ? parsed.endsAt : null;
  let step = parsed.step as BouclierStep;
  if ((step === "timer" || step === "check") && endsAt === null) step = "mission";

  return {
    startedAt: parsed.startedAt,
    step,
    trigger: TRIGGER_IDS.includes(parsed.trigger as CravingTrigger)
      ? (parsed.trigger as CravingTrigger)
      : null,
    mission: MISSION_IDS.includes(parsed.mission as CravingMission)
      ? (parsed.mission as CravingMission)
      : null,
    endsAt,
    extensions: toCount(parsed.extensions),
  };
};

/** Temps restant calculé depuis l'horodatage de fin (jamais décrémenté). */
export const remainingMs = (endsAt: number | null, now: number = Date.now()): number =>
  endsAt === null ? 0 : Math.max(0, endsAt - now);

/** Étape réellement affichée : un minuteur échu mène à « Alors ? ». */
export const resolveStep = (session: BouclierSession, now: number = Date.now()): BouclierStep =>
  session.step === "timer" && remainingMs(session.endsAt, now) === 0 ? "check" : session.step;

// ---------- Réglages ----------

export const DEFAULT_PHRASE = "Cette envie va passer. Tiens 10 minutes.";

export interface BouclierSettings {
  phrase: string;
  plan: string;
}

export const loadBouclierSettings = (): BouclierSettings => {
  const parsed = readJson(SETTINGS_KEY);
  if (!isObject(parsed)) return { phrase: "", plan: "" };
  return {
    phrase: typeof parsed.phrase === "string" ? parsed.phrase : "",
    plan: typeof parsed.plan === "string" ? parsed.plan : "",
  };
};

export const saveBouclierSettings = (settings: BouclierSettings): void => {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignoré
  }
};

/** Phrase de l'étape « Stop » : celle de l'utilisateur, sinon la phrase par défaut. */
export const getPhrase = (): string => loadBouclierSettings().phrase.trim() || DEFAULT_PHRASE;

export const getPlan = (): string => loadBouclierSettings().plan.trim();

// ---------- Statistiques ----------

/** Nombre d'envies enregistrées à partir duquel on affiche les tendances. */
export const INSIGHTS_MIN = 5;

export interface CravingStats {
  passedLast30: number;
  passedTotal: number;
  total: number;
  /** Créneau de 2 h le plus fréquent, ex. « 14 h – 16 h ». null avant INSIGHTS_MIN. */
  topSlot: string | null;
  /** Déclencheur le plus fréquent. null avant INSIGHTS_MIN. */
  topTrigger: string | null;
}

const mostFrequent = <T,>(values: T[]): T | null => {
  const counts = new Map<T, number>();
  let best: T | null = null;
  let bestCount = 0;
  values.forEach((value) => {
    const count = (counts.get(value) ?? 0) + 1;
    counts.set(value, count);
    if (count > bestCount) {
      best = value;
      bestCount = count;
    }
  });
  return best;
};

export const getCravingStats = (
  cravings: Craving[] = loadCravings(),
  now: Date = new Date()
): CravingStats => {
  const since = now.getTime() - 30 * 24 * 60 * 60 * 1000;
  const passed = cravings.filter((c) => c.outcome === "passed");
  const hasInsights = cravings.length >= INSIGHTS_MIN;

  const slotStart = hasInsights
    ? mostFrequent(cravings.map((c) => Math.floor(new Date(c.startedAt).getHours() / 2) * 2))
    : null;
  const trigger = hasInsights ? mostFrequent(cravings.map((c) => c.trigger)) : null;

  return {
    passedLast30: passed.filter((c) => new Date(c.startedAt).getTime() >= since).length,
    passedTotal: passed.length,
    total: cravings.length,
    topSlot: slotStart === null ? null : `${slotStart} h – ${slotStart + 2} h`,
    topTrigger: trigger === null ? null : TRIGGERS.find((t) => t.id === trigger)?.label ?? null,
  };
};
