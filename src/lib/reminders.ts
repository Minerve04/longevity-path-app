// Gestion centralisée des rappels (persistance localStorage + fallback in-app)
import { toDateKey } from "@/lib/history";
import { readStoredDay } from "@/lib/day";
import { loadHiddenElements } from "@/lib/elements";
import { loadGoals } from "@/lib/goals";
import { computeProgress } from "@/lib/progress";

export interface Reminder {
  id: string;
  title: string;
  time: string; // "HH:mm"
  enabled: boolean;
}

export const REMINDERS_KEY = "longevity-reminders";
export const REMINDERS_ENABLED_KEY = "hero-reminders-enabled";
const FIRED_KEY = "hero-reminders-fired";

export const DEFAULT_REMINDERS: Reminder[] = [
  { id: "1", title: "Suppléments du matin", time: "08:00", enabled: true },
  { id: "2", title: "Session sport", time: "09:00", enabled: true },
  { id: "3", title: "Tisane antioxydante", time: "20:00", enabled: true },
];

export const loadReminders = (): Reminder[] => {
  try {
    const raw = localStorage.getItem(REMINDERS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed as Reminder[];
    }
  } catch {
    // valeurs par défaut
  }
  return DEFAULT_REMINDERS;
};

/**
 * Première ouverture : crée les trois rappels par défaut dans le système
 * configurable. Ils restent ensuite modifiables et supprimables (une liste
 * vidée par l'utilisateur n'est pas recréée).
 */
export const ensureDefaultReminders = (): void => {
  try {
    if (localStorage.getItem(REMINDERS_KEY) === null) {
      localStorage.setItem(REMINDERS_KEY, JSON.stringify(DEFAULT_REMINDERS));
    }
  } catch {
    // stockage indisponible : on garde les valeurs par défaut en mémoire
  }
};

export const saveReminders = (reminders: Reminder[]): void => {
  localStorage.setItem(REMINDERS_KEY, JSON.stringify(reminders));
  window.dispatchEvent(new Event("hero-reminders-changed"));
};

export const areRemindersEnabled = (): boolean =>
  localStorage.getItem(REMINDERS_ENABLED_KEY) !== "false";

export const setRemindersEnabled = (enabled: boolean): void => {
  localStorage.setItem(REMINDERS_ENABLED_KEY, enabled ? "true" : "false");
  window.dispatchEvent(new Event("hero-reminders-changed"));
};

const todayKey = () => toDateKey();

type FiredMap = { date: string; ids: string[] };

const loadFired = (): FiredMap => {
  try {
    const raw = localStorage.getItem(FIRED_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as FiredMap;
      if (parsed.date === todayKey()) return parsed;
    }
  } catch {
    // reset
  }
  return { date: todayKey(), ids: [] };
};

export const hasFiredToday = (id: string): boolean => loadFired().ids.includes(id);

export const markFiredToday = (id: string): void => {
  const fired = loadFired();
  if (!fired.ids.includes(id)) fired.ids.push(id);
  localStorage.setItem(FIRED_KEY, JSON.stringify(fired));
};

/** Rappels dont l'heure est passée aujourd'hui et qui n'ont pas encore été déclenchés. */
export const getDueReminders = (now: Date = new Date()): Reminder[] => {
  if (!areRemindersEnabled()) return [];
  const current = now.getHours() * 60 + now.getMinutes();
  return loadReminders().filter((r) => {
    if (!r.enabled || hasFiredToday(r.id)) return false;
    const [h, m] = r.time.split(":").map(Number);
    if (Number.isNaN(h) || Number.isNaN(m)) return false;
    const target = h * 60 + m;
    // Fenêtre de 10 minutes pour éviter de spammer d'anciens rappels
    return current >= target && current - target <= 10;
  });
};

const readList = (key: string): { id: string; label: string }[] => {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

/**
 * Rappels par défaut (non renommés) : inutile de rappeler ce qui est déjà fait
 * aujourd'hui. Les rappels créés ou renommés par l'utilisateur sonnent toujours.
 */
export const isReminderTaskDone = (reminder: Reminder, now: Date = new Date()): boolean => {
  const original = DEFAULT_REMINDERS.find((d) => d.id === reminder.id);
  if (!original || original.title !== reminder.title) return false;
  try {
    const day = readStoredDay(now);
    if (!day) return false;
    const hidden = loadHiddenElements();
    if (reminder.id === "2") {
      const progress = computeProgress({
        day,
        goals: loadGoals(),
        hidden,
        customExercises: readList("hero-custom-exercises"),
        customSupplements: [],
      });
      return progress.sportTotal > 0 && progress.sportPct >= 100;
    }
    const ids =
      reminder.id === "1"
        ? (["codLiverOil", "pumpkinOil", "garlicCapsule"] as const)
        : (["antioxidantTea"] as const);
    const visible = ids.filter((id) => !hidden.includes(id));
    return visible.length > 0 && visible.every((id) => day.supplements[id]);
  } catch {
    return false;
  }
};
