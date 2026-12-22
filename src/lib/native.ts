// Versions iPhone et Android (Capacitor). Sur le web, rien de ce fichier ne s'exécute.
import { Capacitor } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";
import { Preferences } from "@capacitor/preferences";
import i18n, { LANGUAGE_KEY, setLanguage, type Language } from "@/i18n";
import { listAppKeys } from "@/lib/storage";
import {
  areRemindersEnabled,
  isReminderTaskDone,
  loadReminders,
  reminderTitle,
} from "@/lib/reminders";
import { planReminders } from "@/lib/reminder-plan";
import { ensureStarterSetup } from "@/lib/starter";
import { isNudgeEnabled, planNudges } from "@/lib/nudge";
import type { NotificationPermission } from "@/lib/notifications";

export const isNative = (): boolean => Capacitor.isNativePlatform();

const CHANNEL_ID = "reminders";
const MIRROR_KEY = "ulysse-data";

let permission: NotificationPermission = "default";
export const nativePermission = (): NotificationPermission => permission;

const readPermission = (display: string): NotificationPermission =>
  display === "granted" ? "granted" : display === "denied" ? "denied" : "default";

export const refreshPermission = async () => {
  permission = readPermission((await LocalNotifications.checkPermissions()).display);
};

export const requestNativePermission = async (): Promise<NotificationPermission> => {
  permission = readPermission((await LocalNotifications.requestPermissions()).display);
  void syncNativeReminders();
  return permission;
};

/* ---------- Rappels : programmés dans le système, appli fermée comprise ---------- */

let queue: Promise<void> = Promise.resolve();

const applyReminders = async () => {
  const { notifications: pending } = await LocalNotifications.getPending();
  if (pending.length > 0) {
    await LocalNotifications.cancel({ notifications: pending.map(({ id }) => ({ id })) });
  }
  if (permission !== "granted" || !areRemindersEnabled()) return;

  const now = new Date();
  const plan = planReminders(loadReminders(), now, (reminder) => isReminderTaskDone(reminder));
  const nudges = isNudgeEnabled() ? planNudges(now) : [];
  if (plan.length === 0 && nudges.length === 0) return;
  // Sinon Android ouvre la page « Alarmes et rappels » des réglages au premier lancement
  const common = { channelId: CHANNEL_ID, isExactNotification: false } as const;
  await LocalNotifications.schedule({
    notifications: [
      ...plan.map(({ id, reminder, at }) => ({
        ...common,
        id,
        title: i18n.t("reminders.notifTitle"),
        body: reminderTitle(reminder),
        schedule: { at, allowWhileIdle: true },
      })),
      ...nudges.map(({ id, days, at }) => ({
        ...common,
        id,
        title: i18n.t("nudge.title"),
        body: i18n.t("nudge.body", { count: days }),
        schedule: { at, allowWhileIdle: true },
      })),
    ],
  });
};

/** Reprogramme tous les rappels ; les appels se suivent sans se chevaucher. */
export const syncNativeReminders = (): Promise<void> => {
  if (!isNative()) return Promise.resolve();
  queue = queue.then(applyReminders).catch((error) => {
    console.error("Rappels non programmés", error);
  });
  return queue;
};

/* ---------- Copie de sécurité : iOS peut vider le stockage web s'il manque de place ---------- */

const saveMirror = async () => {
  const data: Record<string, string> = {};
  [...listAppKeys(), LANGUAGE_KEY].forEach((key) => {
    const value = localStorage.getItem(key);
    if (value !== null) data[key] = value;
  });
  await Preferences.set({ key: MIRROR_KEY, value: JSON.stringify(data) });
};

const restoreMirror = async () => {
  if (listAppKeys().length > 0) return;
  const { value } = await Preferences.get({ key: MIRROR_KEY });
  if (!value) return;
  const data = JSON.parse(value) as Record<string, string>;
  Object.entries(data).forEach(([key, item]) => localStorage.setItem(key, item));
  if (data[LANGUAGE_KEY]) setLanguage(data[LANGUAGE_KEY] as Language);
};

/** À appeler après un effacement volontaire, pour que les données ne reviennent pas. */
export const clearMirror = async (): Promise<void> => {
  if (isNative()) await Preferences.remove({ key: MIRROR_KEY });
};

/** Toucher une notification ouvre Aujourd'hui. Renvoie la fonction de nettoyage. */
export const onReminderOpened = (openToday: () => void): (() => void) => {
  if (!isNative()) return () => {};
  const handle = LocalNotifications.addListener("localNotificationActionPerformed", openToday);
  return () => void handle.then((h) => h.remove()).catch(() => undefined);
};

/** Prépare la version native avant le premier affichage. */
export const initNative = async (): Promise<void> => {
  if (!isNative()) return;
  document.documentElement.classList.add("native");
  await restoreMirror().catch((error) => console.error("Copie de sécurité illisible", error));
  ensureStarterSetup();
  await refreshPermission().catch(() => undefined);
  if (Capacitor.getPlatform() === "android") {
    await LocalNotifications.createChannel({
      id: CHANNEL_ID,
      name: i18n.t("reminders.channelName"),
      description: i18n.t("reminders.channelDescription"),
      importance: 4,
    }).catch(() => undefined);
  }
  void syncNativeReminders();

  window.addEventListener("hero-reminders-changed", () => void syncNativeReminders());
  i18n.on("languageChanged", () => void syncNativeReminders());
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      void saveMirror().catch(() => undefined);
      void syncNativeReminders();
    } else {
      // L'autorisation a pu changer dans les réglages du téléphone
      void refreshPermission().catch(() => undefined).then(syncNativeReminders);
    }
  });
};
