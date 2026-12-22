import type { Reminder } from "@/lib/reminders";

/** iOS garde au plus 64 notifications en attente par appli. */
const MAX_PENDING = 60; // + 2 relances d'exercice (voir nudge.ts)
const MAX_DAYS = 30;

export interface PlannedReminder {
  id: number;
  reminder: Reminder;
  at: Date;
}

/**
 * Prochaines notifications à programmer, jour par jour. Le plan est refait à chaque
 * ouverture de l'appli ; un rappel déjà accompli aujourd'hui repart demain.
 */
export const planReminders = (
  reminders: Reminder[],
  now: Date,
  isDone: (reminder: Reminder) => boolean,
): PlannedReminder[] => {
  const active = reminders
    .filter((r) => r.enabled && /^\d{1,2}:\d{2}$/.test(r.time))
    .slice(0, MAX_PENDING);
  if (active.length === 0) return [];
  const days = Math.min(MAX_DAYS, Math.floor(MAX_PENDING / active.length));

  const plan: PlannedReminder[] = [];
  for (let day = 0; day < days; day++) {
    active.forEach((reminder, index) => {
      const [hours, minutes] = reminder.time.split(":").map(Number);
      const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + day, hours, minutes);
      if (at <= now || (day === 0 && isDone(reminder))) return;
      plan.push({ id: day * 100 + index + 1, reminder, at });
    });
  }
  return plan;
};
