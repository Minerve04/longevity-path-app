// Données d'une journée (clé `longevity-YYYY-MM-DD`, en heure LOCALE).
// Les clés localStorage gardent leurs préfixes historiques (« hero- », « longevity- »).
import { toDateKey } from "@/lib/history";

export const DAILY_PREFIX = "longevity-";

export const getDailyKey = (date: Date | string = new Date()): string =>
  `${DAILY_PREFIX}${typeof date === "string" ? date : toDateKey(date)}`;

/** Ancien format : date UTC (toISOString). */
const getUtcDateKey = (date: Date): string => date.toISOString().split("T")[0];
/** Très ancien format : toDateString(). */
const getLegacyDailyKey = (date: Date): string => `${DAILY_PREFIX}${date.toDateString()}`;

export interface DayItem {
  id: string;
  label: string;
}

export interface SupplementsState {
  codLiverOil: boolean;
  pumpkinOil: boolean;
  garlicCapsule: boolean;
  antioxidantTea: boolean;
}

export type CheckedState = Record<string, boolean>;

export interface DayState {
  pushups: number;
  abs: number;
  squats: number;
  footing: boolean;
  bikeComplete: boolean;
  supplements: SupplementsState;
  exerciseChecked: CheckedState;
  supplementChecked: CheckedState;
  activeCure: string | null;
  cureTasks: DayItem[];
  cureChecked: CheckedState;
}

export const emptyDay = (): DayState => ({
  pushups: 0,
  abs: 0,
  squats: 0,
  footing: false,
  bikeComplete: false,
  supplements: {
    codLiverOil: false,
    pumpkinOil: false,
    garlicCapsule: false,
    antioxidantTea: false,
  },
  exerciseChecked: {},
  supplementChecked: {},
  activeCure: null,
  cureTasks: [],
  cureChecked: {},
});

const num = (value: unknown): number =>
  typeof value === "number" && Number.isFinite(value) ? value : 0;

const checkedFrom = (list: unknown, fallback: unknown): CheckedState => {
  if (Array.isArray(list)) {
    const checked: CheckedState = {};
    list.forEach((item) => {
      if (item && typeof item.id === "string") checked[item.id] = !!item.checked;
    });
    return checked;
  }
  return fallback && typeof fallback === "object" ? (fallback as CheckedState) : {};
};

const parseDay = (raw: string | null): DayState | null => {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw);
    if (!data || typeof data !== "object" || Array.isArray(data)) return null;
    const base = emptyDay();
    return {
      pushups: num(data.pushups),
      abs: num(data.abs),
      squats: num(data.squats),
      footing: !!data.footing,
      bikeComplete: !!data.bikeComplete,
      supplements: {
        ...base.supplements,
        ...(data.supplements && typeof data.supplements === "object" ? data.supplements : {}),
      },
      exerciseChecked: checkedFrom(data.customExercises, data.exerciseChecked),
      supplementChecked: checkedFrom(data.customSupplements, data.supplementChecked),
      activeCure: typeof data.activeCure === "string" ? data.activeCure : null,
      cureTasks: Array.isArray(data.cureTasks) ? data.cureTasks : [],
      cureChecked:
        data.cureChecked && typeof data.cureChecked === "object" ? data.cureChecked : {},
    };
  } catch {
    return null;
  }
};

/** Lecture seule des données enregistrées pour un jour (null si absentes). */
export const readStoredDay = (date: Date | string = new Date()): DayState | null =>
  parseDay(localStorage.getItem(getDailyKey(date)));

/**
 * Reprend les données enregistrées sous d'anciens formats de clé.
 * - toDateString() : déplacées vers la clé locale du jour.
 * - date UTC : uniquement quand la date UTC est EN AVANCE sur la date locale
 *   (les données de ce soir avaient été rangées sous « demain »). Quand la date
 *   UTC est en retard (après minuit en France), la clé UTC est la journée d'hier :
 *   on ne la recopie pas, sinon la veille serait réécrite dans la nouvelle journée.
 */
export const migrateDailyKeys = (now: Date = new Date()): void => {
  const localKey = getDailyKey(now);
  if (localStorage.getItem(localKey) !== null) return;

  const legacyKey = getLegacyDailyKey(now);
  const legacy = localStorage.getItem(legacyKey);
  if (legacy !== null) {
    localStorage.setItem(localKey, legacy);
    localStorage.removeItem(legacyKey);
    return;
  }

  const utcDate = getUtcDateKey(now);
  if (utcDate > toDateKey(now)) {
    const utcKey = `${DAILY_PREFIX}${utcDate}`;
    const utc = localStorage.getItem(utcKey);
    if (utc !== null) {
      localStorage.setItem(localKey, utc);
      localStorage.removeItem(utcKey);
    }
  }
};

const LOOKBACK_DAYS = 30;

/** Cure en cours lors de la dernière journée enregistrée avant `now`. */
const previousCure = (now: Date): Pick<DayState, "activeCure" | "cureTasks"> => {
  const cursor = new Date(now);
  for (let i = 0; i < LOOKBACK_DAYS; i++) {
    cursor.setDate(cursor.getDate() - 1);
    const day = readStoredDay(cursor);
    if (day) return { activeCure: day.activeCure, cureTasks: day.cureTasks };
  }
  return { activeCure: null, cureTasks: [] };
};

/**
 * État du jour : données enregistrées si elles existent, sinon une journée
 * neuve (compteurs à zéro, cases décochées) qui conserve la cure active.
 */
export const loadDayState = (now: Date = new Date()): DayState => {
  migrateDailyKeys(now);
  const stored = readStoredDay(now);
  if (stored) return stored;
  return { ...emptyDay(), ...previousCure(now) };
};

/** Enregistre la journée `dateKey` (YYYY-MM-DD) — jamais une autre. */
export const saveDayState = (
  dateKey: string,
  day: DayState,
  customExercises: DayItem[],
  customSupplements: DayItem[]
): void => {
  const data = {
    pushups: day.pushups,
    abs: day.abs,
    squats: day.squats,
    footing: day.footing,
    bikeComplete: day.bikeComplete,
    supplements: day.supplements,
    // Libellés conservés avec la journée pour les statistiques
    customExercises: customExercises.map((e) => ({
      id: e.id,
      label: e.label,
      checked: day.exerciseChecked[e.id] || false,
    })),
    customSupplements: customSupplements.map((s) => ({
      id: s.id,
      label: s.label,
      checked: day.supplementChecked[s.id] || false,
    })),
    activeCure: day.activeCure,
    cureTasks: day.cureTasks,
    cureChecked: day.cureChecked,
  };
  localStorage.setItem(getDailyKey(dateKey), JSON.stringify(data));
};
