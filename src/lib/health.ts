// Connexion à Health Connect (Android) : lecture seule des séances de course et
// de vélo, de leur distance et des pas du jour. Rien n'est écrit dans Health
// Connect et rien ne quitte l'appareil. Seul ce fichier touche au plugin.
import { Capacitor } from "@capacitor/core";
import { Health, type Workout } from "@capgo/capacitor-health";
import { toKm } from "@/lib/day";

export const HEALTH_KEY = "hero-health-sync";

/** Ce qu'Ulysse lit, et rien d'autre (le manifeste Android retire le reste). */
const READ = ["workouts", "distance", "steps"] as const;

const RUN_TYPES = new Set(["running", "runningTreadmill"]);
const BIKE_TYPES = new Set(["cycling", "bikingStationary", "handCycling"]);

export interface DayActivity {
  run: boolean;
  runKm: number;
  bike: boolean;
  bikeKm: number;
  steps: number;
}

export const emptyActivity = (): DayActivity => ({
  run: false,
  runKm: 0,
  bike: false,
  bikeKm: 0,
  steps: 0,
});

/** Course et vélo du jour à partir des séances lues (distances en mètres). */
export const summarizeWorkouts = (workouts: Pick<Workout, "workoutType" | "totalDistance">[]) => {
  const activity = emptyActivity();
  let runM = 0;
  let bikeM = 0;
  workouts.forEach(({ workoutType, totalDistance }) => {
    const meters = typeof totalDistance === "number" && totalDistance > 0 ? totalDistance : 0;
    if (RUN_TYPES.has(workoutType)) {
      activity.run = true;
      runM += meters;
    } else if (BIKE_TYPES.has(workoutType)) {
      activity.bike = true;
      bikeM += meters;
    }
  });
  activity.runKm = toKm(runM / 1000);
  activity.bikeKm = toKm(bikeM / 1000);
  return activity;
};

export interface SportFields {
  footing: boolean;
  footingKm: number;
  bikeComplete: boolean;
  bikeKm: number;
}

/**
 * Ce que Health Connect ajoute à la journée : on coche et on remplit les km,
 * sans jamais décocher ni écraser une distance saisie à la main.
 */
export const mergeActivity = (day: SportFields, activity: DayActivity): SportFields => ({
  footing: day.footing || activity.run,
  footingKm: day.footingKm > 0 ? day.footingKm : activity.runKm,
  bikeComplete: day.bikeComplete || activity.bike,
  bikeKm: day.bikeKm > 0 ? day.bikeKm : activity.bikeKm,
});

export const APPLIED_KEY = "hero-health-applied";

/**
 * Ne garde que ce qui n'a pas encore été repris ce jour-là, et le note.
 * Ainsi, une séance décochée à la main n'est pas recochée à la synchro suivante.
 */
export const takeNewActivity = (dayKey: string, activity: DayActivity): DayActivity => {
  let applied: { day?: string; run?: boolean; bike?: boolean } = {};
  try {
    applied = JSON.parse(localStorage.getItem(APPLIED_KEY) ?? "{}") ?? {};
  } catch {
    applied = {};
  }
  if (applied.day !== dayKey) applied = { day: dayKey };
  const fresh = { ...activity };
  if (applied.run) {
    fresh.run = false;
    fresh.runKm = 0;
  }
  if (applied.bike) {
    fresh.bike = false;
    fresh.bikeKm = 0;
  }
  applied.run = applied.run || activity.run;
  applied.bike = applied.bike || activity.bike;
  localStorage.setItem(APPLIED_KEY, JSON.stringify(applied));
  return fresh;
};

/** Disponible seulement dans l'application Android (pas sur le web). */
export const isHealthSupported = (): boolean =>
  Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android";

export const isHealthEnabled = (): boolean =>
  isHealthSupported() && localStorage.getItem(HEALTH_KEY) === "on";

export type HealthAvailability = "available" | "missing" | "unsupported";

export const healthAvailability = async (): Promise<HealthAvailability> => {
  if (!isHealthSupported()) return "unsupported";
  try {
    const result = await Health.isAvailable();
    return result.available ? "available" : "missing";
  } catch {
    return "missing";
  }
};

/** Demande l'accès en lecture. Vrai si les séances sont autorisées. */
export const connectHealth = async (): Promise<boolean> => {
  if (!isHealthSupported()) return false;
  try {
    const status = await Health.requestAuthorization({ read: [...READ] });
    const ok = status.readAuthorized.includes("workouts");
    if (ok) localStorage.setItem(HEALTH_KEY, "on");
    return ok;
  } catch {
    return false;
  }
};

/** Coupe la synchronisation dans Ulysse (les droits se retirent dans Health Connect). */
export const disconnectHealth = (): void => {
  localStorage.removeItem(HEALTH_KEY);
  localStorage.removeItem(APPLIED_KEY);
};

export const openHealthSettings = async (): Promise<void> => {
  try {
    await Health.openHealthConnectSettings();
  } catch {
    // Health Connect absent : rien à ouvrir
  }
};

const dayBounds = (date: Date) => {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { startDate: start.toISOString(), endDate: end.toISOString() };
};

/** Activité de la journée locale `date`, ou null si la lecture échoue. */
export const readDayActivity = async (date: Date = new Date()): Promise<DayActivity | null> => {
  if (!isHealthEnabled()) return null;
  const bounds = dayBounds(date);
  try {
    const { workouts } = await Health.queryWorkouts({ ...bounds, limit: 50 });
    const activity = summarizeWorkouts(workouts ?? []);
    try {
      const { samples } = await Health.queryAggregated({
        dataType: "steps",
        ...bounds,
        bucket: "day",
        aggregation: "sum",
      });
      const steps = (samples ?? []).reduce((sum, s) => sum + (Number(s.value) || 0), 0);
      activity.steps = Math.max(0, Math.round(steps));
    } catch {
      // Pas d'accès aux pas : on garde les séances
    }
    return activity;
  } catch {
    return null;
  }
};
