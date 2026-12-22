// Relance douce quand l'exercice s'arrête : une notification après 3 jours puis 7 jours
// sans exercice, et un mot discret sur Aujourd'hui. Jamais de message alarmant.
import { DayState, readStoredDay } from "@/lib/day";
import { toDateKey } from "@/lib/history";

export const NUDGE_KEY = "hero-exercise-nudge";
const DISMISSED_KEY = "hero-exercise-nudge-dismissed";
/** Jours sans exercice qui déclenchent une notification. */
export const NUDGE_DAYS = [3, 7] as const;
const NUDGE_HOUR = 18;
/** Au-delà, on ne remonte pas plus loin dans l'historique. */
const LOOKBACK_DAYS = 60;
/** Identifiants hors de la plage des rappels quotidiens. */
const NUDGE_ID_BASE = 9000;

export const isNudgeEnabled = (): boolean => localStorage.getItem(NUDGE_KEY) !== "off";

export const setNudgeEnabled = (enabled: boolean): void => {
  if (enabled) localStorage.removeItem(NUDGE_KEY);
  else localStorage.setItem(NUDGE_KEY, "off");
  window.dispatchEvent(new Event("hero-reminders-changed"));
};

const customExerciseIds = (): string[] => {
  try {
    const list = JSON.parse(localStorage.getItem("hero-custom-exercises") || "[]");
    return Array.isArray(list) ? list.map((item) => item?.id).filter((id) => typeof id === "string") : [];
  } catch {
    return [];
  }
};

/** Une séance, même petite : compteurs, footing, vélo, distance ou exercice personnel. */
export const isExerciseDay = (day: DayState, customIds: string[] = customExerciseIds()): boolean =>
  day.pushups > 0 ||
  day.abs > 0 ||
  day.squats > 0 ||
  day.footing ||
  day.bikeComplete ||
  day.footingKm > 0 ||
  day.bikeKm > 0 ||
  Object.values(day.exerciseChecked).some(Boolean) ||
  customIds.some((id) => (day.counterValues[id] ?? 0) > 0);

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
const addDays = (date: Date, days: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

/**
 * Point de départ de l'inactivité : le dernier jour avec exercice ou, à défaut,
 * le premier jour d'utilisation récent. null si l'appli n'a encore rien enregistré.
 */
export const inactivityStart = (now: Date = new Date(), todayWithoutExercise = false): Date | null => {
  const ids = customExerciseIds();
  // Aujourd'hui tel qu'affiché fait foi : l'enregistrement peut avoir un temps de retard
  let earliest: Date | null = todayWithoutExercise ? startOfDay(now) : null;
  for (let back = todayWithoutExercise ? 1 : 0; back <= LOOKBACK_DAYS; back++) {
    const date = addDays(startOfDay(now), -back);
    const day = readStoredDay(date);
    if (!day) continue;
    if (isExerciseDay(day, ids)) return date;
    earliest = date;
  }
  return earliest;
};

/** Jours entiers depuis le dernier exercice (0 = aujourd'hui), null si inconnu. */
export const daysWithoutExercise = (now: Date = new Date(), todayWithoutExercise = false): number | null => {
  const start = inactivityStart(now, todayWithoutExercise);
  if (!start) return null;
  return Math.round((startOfDay(now).getTime() - start.getTime()) / 86_400_000);
};

export interface PlannedNudge {
  id: number;
  days: number;
  at: Date;
}

/** Notifications à venir, à 18 h, 3 puis 7 jours après le dernier exercice. Rien ensuite. */
export const planNudges = (now: Date = new Date()): PlannedNudge[] => {
  const start = inactivityStart(now);
  if (!start) return [];
  return NUDGE_DAYS.map((days, index) => {
    const day = addDays(start, days);
    return { id: NUDGE_ID_BASE + index + 1, days, at: new Date(day.getFullYear(), day.getMonth(), day.getDate(), NUDGE_HOUR) };
  }).filter(({ at }) => at > now);
};

/** Le mot sur Aujourd'hui : à partir de 3 jours, jusqu'à ce qu'on le ferme pour la journée. */
/** À appeler quand aucune séance n'est notée aujourd'hui. */
export const shouldShowNudge = (now: Date = new Date()): number | null => {
  if (!isNudgeEnabled() || localStorage.getItem(DISMISSED_KEY) === toDateKey(now)) return null;
  const days = daysWithoutExercise(now, true);
  return days !== null && days >= NUDGE_DAYS[0] ? days : null;
};

export const dismissNudgeToday = (now: Date = new Date()): void => {
  localStorage.setItem(DISMISSED_KEY, toDateKey(now));
};
