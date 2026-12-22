// Rappels de l'appli mobile : notifications locales programmées par le système,
// qui arrivent même appli fermée. SEUL fichier qui parle au plugin
// @capacitor/local-notifications, chargé dynamiquement et seulement en natif.
// Sur le web, tout ici ne fait rien et le plugin n'est jamais chargé.
//
// Limite acceptée : une notification programmée ne sait pas si la tâche est déjà
// faite. La règle « ne pas rappeler ce qui est déjà fait » ne vaut donc que pour
// les rappels affichés dans l'appli (voir ReminderRunner).
import { Capacitor } from "@capacitor/core";
import type { LocalNotificationsPlugin } from "@capacitor/local-notifications";
import i18n from "@/i18n";
import { areRemindersEnabled, loadReminders, reminderTitle, type Reminder } from "@/lib/reminders";

export type ReminderPermission = "granted" | "denied" | "default";

export const REMINDER_CHANNEL_ID = "reminders";
/** Marque nos notifications : on n'annule jamais que celles-là. */
export const REMINDER_SOURCE = "ulysse-reminder";
const SMALL_ICON = "ic_stat_ulysse";

export const isNativeReminders = (): boolean => Capacitor.isNativePlatform();

let pluginPromise: Promise<LocalNotificationsPlugin> | null = null;
const loadPlugin = (): Promise<LocalNotificationsPlugin> => {
  if (!pluginPromise) {
    pluginPromise = import("@capacitor/local-notifications").then((m) => m.LocalNotifications);
    pluginPromise.catch(() => {
      pluginPromise = null;
    });
  }
  return pluginPromise;
};

const toPermission = (state: string | undefined): ReminderPermission =>
  state === "granted" ? "granted" : state === "denied" ? "denied" : "default";

/** Permission de notification du téléphone (toujours « denied » sur le web : non concerné). */
export const getNativePermission = async (): Promise<ReminderPermission> => {
  if (!isNativeReminders()) return "denied";
  try {
    const plugin = await loadPlugin();
    return toPermission((await plugin.checkPermissions()).display);
  } catch {
    return "denied";
  }
};

/** Demande explicite (Android 13+). À n'appeler qu'après une action de l'utilisateur. */
export const requestNativePermission = async (): Promise<ReminderPermission> => {
  if (!isNativeReminders()) return "denied";
  let result: ReminderPermission = "denied";
  try {
    const plugin = await loadPlugin();
    result = toPermission((await plugin.requestPermissions()).display);
  } catch {
    result = "denied";
  }
  void syncNativeReminders();
  return result;
};

/** « HH:mm » valide → heure et minute, sinon null. */
export const parseReminderTime = (time: unknown): { hour: number; minute: number } | null => {
  if (typeof time !== "string") return null;
  const match = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  return hour <= 23 && minute <= 59 ? { hour, minute } : null;
};

const MAX_ID = 0x7fffffff;

// FNV-1a sur 32 bits, ramené à un entier signé strictement positif
const hashId = (value: string): number => {
  let hash = 0x811c9dc5;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return ((hash >>> 0) & MAX_ID) || 1;
};

/**
 * Identifiants numériques des notifications : stables d'un lancement à l'autre
 * (dérivés de l'id du rappel), positifs, sur 32 bits signés, et uniques dans la
 * liste (en cas de collision, le suivant dans l'ordre des ids prend le numéro libre).
 */
export const nativeReminderIds = (reminderIds: string[]): Map<string, number> => {
  const ids = new Map<string, number>();
  const used = new Set<number>();
  [...new Set(reminderIds)].sort().forEach((reminderId) => {
    let id = hashId(reminderId);
    while (used.has(id)) id = id >= MAX_ID ? 1 : id + 1;
    used.add(id);
    ids.set(reminderId, id);
  });
  return ids;
};

const isOurs = (extra: unknown): boolean =>
  !!extra && typeof extra === "object" && (extra as { source?: unknown }).source === REMINDER_SOURCE;

const runSync = async (): Promise<void> => {
  const plugin = await loadPlugin();

  // 1. On repart de zéro, en n'annulant que les notifications d'Ulysse
  const pending = await plugin.getPending();
  const ours = pending.notifications.filter((n) => isOurs(n.extra)).map((n) => ({ id: n.id }));
  if (ours.length > 0) await plugin.cancel({ notifications: ours });

  // 2. Rien à programmer si les rappels sont coupés ou la permission absente
  if (!areRemindersEnabled()) return;
  if (toPermission((await plugin.checkPermissions()).display) !== "granted") return;

  const reminders = loadReminders().filter(
    (r): r is Reminder => !!r && typeof r === "object" && r.id !== undefined && r.id !== null
  );
  const ids = nativeReminderIds(reminders.map((r) => String(r.id)));

  // 3. Canal Android (nom traduit ; recréer un canal existant met son nom à jour)
  if (Capacitor.getPlatform() === "android") {
    await plugin.createChannel({
      id: REMINDER_CHANNEL_ID,
      name: i18n.t("reminders.channelName"),
      description: i18n.t("reminders.channelDescription"),
      importance: 4,
      visibility: 1,
    });
  }

  // 4. Un rappel à la fois : une heure invalide ou un échec ne bloque pas les autres
  const seen = new Set<string>();
  for (const reminder of reminders) {
    const key = String(reminder.id);
    if (!reminder.enabled || seen.has(key)) continue;
    seen.add(key);
    const time = parseReminderTime(reminder.time);
    if (!time) continue;
    try {
      await plugin.schedule({
        notifications: [
          {
            id: ids.get(key)!,
            title: i18n.t("reminders.notifTitle"),
            body: reminderTitle(reminder),
            channelId: REMINDER_CHANNEL_ID,
            smallIcon: SMALL_ICON,
            // Répétition quotidienne. Alarme inexacte : un léger décalage est accepté,
            // aucune permission d'alarme exacte n'est demandée.
            schedule: { on: { hour: time.hour, minute: time.minute }, allowWhileIdle: true },
            isExactNotification: false,
            extra: { source: REMINDER_SOURCE, reminderId: key },
          },
        ],
      });
    } catch {
      // rappel ignoré, les suivants sont programmés quand même
    }
  }
};

let generation = 0;
let queue: Promise<void> = Promise.resolve();

/**
 * Aligne les notifications programmées sur les rappels enregistrés.
 * Les demandes s'exécutent une par une ; une demande dépassée par une plus
 * récente est sautée : la dernière l'emporte, avec l'état lu au moment où elle passe.
 */
export const syncNativeReminders = (): Promise<void> => {
  if (!isNativeReminders()) return Promise.resolve();
  const mine = ++generation;
  queue = queue
    .then(() => (mine === generation ? runSync() : undefined))
    .catch(() => undefined);
  return queue;
};

/**
 * Branche les resynchronisations (démarrage, retour au premier plan, rappels
 * modifiés, changement de langue) et l'appui sur une notification.
 * Ne fait rien sur le web. Renvoie la fonction de nettoyage.
 */
export const startNativeReminders = (onOpenToday: () => void): (() => void) => {
  if (!isNativeReminders()) return () => {};

  let stopped = false;
  const cleanups: Array<() => void> = [];
  const sync = () => void syncNativeReminders();
  const onVisible = () => {
    if (document.visibilityState === "visible") sync();
  };

  window.addEventListener("hero-reminders-changed", sync);
  document.addEventListener("visibilitychange", onVisible);
  i18n.on("languageChanged", sync);
  cleanups.push(() => {
    window.removeEventListener("hero-reminders-changed", sync);
    document.removeEventListener("visibilitychange", onVisible);
    i18n.off("languageChanged", sync);
  });

  const keep = (handle: { remove: () => Promise<void> }) => {
    if (stopped) void handle.remove();
    else cleanups.push(() => void handle.remove());
  };

  void (async () => {
    try {
      const plugin = await loadPlugin();
      keep(
        await plugin.addListener("localNotificationActionPerformed", (action) => {
          if (isOurs(action.notification?.extra)) onOpenToday();
        })
      );
    } catch {
      // l'appui ouvrira simplement l'appli
    }
    try {
      const { App } = await import("@capacitor/app");
      keep(
        await App.addListener("appStateChange", ({ isActive }) => {
          if (isActive) sync();
        })
      );
    } catch {
      // visibilitychange suffit
    }
  })();

  sync();

  return () => {
    stopped = true;
    cleanups.forEach((fn) => fn());
  };
};

/** Pour les tests : oublie le plugin chargé et la file d'attente. */
export const __resetNativeRemindersForTests = (): void => {
  pluginPromise = null;
  generation = 0;
  queue = Promise.resolve();
};
