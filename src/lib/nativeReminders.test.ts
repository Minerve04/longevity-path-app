import { beforeEach, describe, expect, it, vi } from "vitest";
import gradle from "../../android/app/build.gradle?raw";
import manifest from "../../android/app/src/main/AndroidManifest.xml?raw";
import { APP_VERSION } from "@/lib/version";

// Plugin simulé : garde les notifications en attente comme le ferait le téléphone.
const fake = vi.hoisted(() => {
  const state = {
    native: false,
    platform: "android",
    loads: 0,
    appLoads: 0,
    permission: "granted",
    requestResult: "granted",
    delay: 0,
    failBody: "" as string,
    pending: [] as any[],
    channels: [] as any[],
    calls: [] as string[],
    listeners: {} as Record<string, (event: any) => void>,
    appListeners: {} as Record<string, (event: any) => void>,
  };
  const wait = () => new Promise((resolve) => setTimeout(resolve, state.delay));
  const plugin = {
    checkPermissions: async () => ({ display: state.permission }),
    requestPermissions: async () => {
      state.calls.push("request");
      state.permission = state.requestResult;
      return { display: state.permission };
    },
    getPending: async () => {
      await wait();
      return { notifications: state.pending.map((n) => ({ ...n })) };
    },
    cancel: async ({ notifications }: { notifications: { id: number }[] }) => {
      await wait();
      state.calls.push("cancel");
      const ids = notifications.map((n) => n.id);
      state.pending = state.pending.filter((n) => !ids.includes(n.id));
    },
    createChannel: async (channel: any) => {
      state.calls.push("channel");
      state.channels = [...state.channels.filter((c) => c.id !== channel.id), channel];
    },
    schedule: async ({ notifications }: { notifications: any[] }) => {
      await wait();
      state.calls.push("schedule");
      for (const n of notifications) {
        if (state.failBody && n.body === state.failBody) throw new Error("refusé");
        state.pending = [...state.pending.filter((p) => p.id !== n.id), n];
      }
      return { notifications: notifications.map((n) => ({ id: n.id })) };
    },
    addListener: async (name: string, fn: (event: any) => void) => {
      state.listeners[name] = fn;
      return { remove: async () => void delete state.listeners[name] };
    },
    changeExactNotificationSetting: async () => {
      state.calls.push("exact-settings");
      return { exact_alarm: "denied" };
    },
  };
  return { state, plugin };
});

vi.mock("@capacitor/core", () => ({
  Capacitor: {
    isNativePlatform: () => fake.state.native,
    getPlatform: () => (fake.state.native ? fake.state.platform : "web"),
  },
}));
vi.mock("@capacitor/local-notifications", () => {
  fake.state.loads++;
  return { LocalNotifications: fake.plugin };
});
vi.mock("@capacitor/app", () => {
  fake.state.appLoads++;
  return {
    App: {
      addListener: async (name: string, fn: (event: any) => void) => {
        fake.state.appListeners[name] = fn;
        return { remove: async () => void delete fake.state.appListeners[name] };
      },
      exitApp: async () => undefined,
    },
  };
});

const FOREIGN = { id: 4242, title: "Autre", body: "Pas à Ulysse", extra: { source: "autre" } };

const load = async () => {
  const mod = await import("@/lib/nativeReminders");
  const reminders = await import("@/lib/reminders");
  const storage = await import("@/lib/storage");
  const { default: i18n } = await import("@/i18n");
  await i18n.changeLanguage("fr");
  return { ...mod, reminders, storage, i18n };
};

const ours = () => fake.state.pending.filter((n) => n.extra?.source === "ulysse-reminder");
const byBody = (body: string) => ours().find((n) => n.body === body);
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(() => {
  vi.resetModules();
  localStorage.clear();
  Object.assign(fake.state, {
    native: true,
    platform: "android",
    loads: 0,
    appLoads: 0,
    permission: "granted",
    requestResult: "granted",
    delay: 0,
    failBody: "",
    pending: [],
    channels: [],
    calls: [],
    listeners: {},
    appListeners: {},
  });
});

describe("sur le web", () => {
  it("ne charge jamais le plugin et ne programme rien", async () => {
    fake.state.native = false;
    const { syncNativeReminders, startNativeReminders, getNativePermission, requestNativePermission, i18n } =
      await load();
    const stop = startNativeReminders(() => undefined);
    await syncNativeReminders();
    window.dispatchEvent(new Event("hero-reminders-changed"));
    await i18n.changeLanguage("en");
    expect(await getNativePermission()).toBe("denied");
    expect(await requestNativePermission()).toBe("denied");
    await flush();
    stop();
    expect(fake.state.loads).toBe(0);
    expect(fake.state.appLoads).toBe(0);
    expect(fake.state.calls).toEqual([]);
  });

  it("garde la permission et la notification du navigateur", async () => {
    fake.state.native = false;
    const created: Array<{ title: string; body?: string }> = [];
    class WebNotification {
      static permission = "granted";
      static requestPermission = vi.fn(async () => "granted");
      onclick: unknown = null;
      constructor(title: string, options?: NotificationOptions) {
        created.push({ title, body: options?.body });
      }
      close() {}
    }
    vi.stubGlobal("Notification", WebNotification);
    const notifications = await import("@/lib/notifications");
    expect(await notifications.getReminderPermission()).toBe("granted");
    expect(await notifications.requestReminderPermission()).toBe("granted");
    expect(WebNotification.requestPermission).toHaveBeenCalledTimes(1);
    notifications.showNotification("Ulysse — Rappel", { body: "Tisane" });
    expect(created).toEqual([{ title: "Ulysse — Rappel", body: "Tisane" }]);
    expect(fake.state.loads).toBe(0);
    vi.unstubAllGlobals();
  });
});

describe("dans l'appli mobile", () => {
  it("programme chaque rappel activé, tous les jours, en alarme inexacte", async () => {
    const { syncNativeReminders } = await load();
    await syncNativeReminders();

    expect(ours()).toHaveLength(3);
    const morning = byBody("Suppléments du matin");
    expect(morning.title).toBe("Ulysse — Rappel");
    expect(morning.schedule).toEqual({ on: { hour: 8, minute: 0 }, allowWhileIdle: true });
    expect(morning.isExactNotification).toBe(false);
    expect(morning.channelId).toBe("reminders");
    expect(morning.smallIcon).toBe("ic_stat_ulysse");
    expect(byBody("Session sport").schedule.on).toEqual({ hour: 9, minute: 0 });
    expect(byBody("Tisane").schedule.on).toEqual({ hour: 20, minute: 0 });

    // Canal « reminders » créé avant toute programmation, avec un nom traduit
    expect(fake.state.channels).toHaveLength(1);
    expect(fake.state.channels[0]).toMatchObject({ id: "reminders", name: "Rappels" });
    expect(fake.state.calls.indexOf("channel")).toBeLessThan(fake.state.calls.indexOf("schedule"));
    // Jamais l'écran de réglage des alarmes exactes
    expect(fake.state.calls).not.toContain("exact-settings");

    const ids = ours().map((n) => n.id);
    expect(new Set(ids).size).toBe(3);
    ids.forEach((id) => {
      expect(Number.isInteger(id)).toBe(true);
      expect(id).toBeGreaterThan(0);
      expect(id).toBeLessThanOrEqual(2147483647);
    });
  });

  it("suit la désactivation, la modification et la suppression, sans toucher aux autres notifications", async () => {
    const { syncNativeReminders, reminders } = await load();
    fake.state.pending = [FOREIGN];
    await syncNativeReminders();
    const sportId = byBody("Session sport").id;

    // Désactivation d'un rappel
    let list = reminders.loadReminders().map((r) => (r.id === "1" ? { ...r, enabled: false } : r));
    reminders.saveReminders(list);
    await syncNativeReminders();
    expect(ours().map((n) => n.body).sort()).toEqual(["Session sport", "Tisane"]);

    // Modification de l'heure et du titre : même identifiant, nouvelle heure
    list = list.map((r) => (r.id === "2" ? { ...r, title: "Course à pied", time: "18:45" } : r));
    reminders.saveReminders(list);
    await syncNativeReminders();
    expect(byBody("Session sport")).toBeUndefined();
    expect(byBody("Course à pied").id).toBe(sportId);
    expect(byBody("Course à pied").schedule.on).toEqual({ hour: 18, minute: 45 });

    // Suppression
    reminders.saveReminders(list.filter((r) => r.id !== "2"));
    await syncNativeReminders();
    expect(ours().map((n) => n.body)).toEqual(["Tisane"]);

    // Rappels coupés
    reminders.setRemindersEnabled(false);
    await syncNativeReminders();
    expect(ours()).toEqual([]);

    expect(fake.state.pending).toEqual([FOREIGN]);
  });

  it("ne programme rien et retire ses notifications si la permission est refusée", async () => {
    const { syncNativeReminders, getNativePermission, requestNativePermission } = await load();
    await syncNativeReminders();
    expect(ours()).toHaveLength(3);

    fake.state.permission = "denied";
    fake.state.pending.push(FOREIGN);
    await syncNativeReminders();
    expect(fake.state.pending).toEqual([FOREIGN]);
    expect(await getNativePermission()).toBe("denied");
    // La permission n'est jamais demandée toute seule
    expect(fake.state.calls).not.toContain("request");

    fake.state.requestResult = "denied";
    expect(await requestNativePermission()).toBe("denied");
    await syncNativeReminders();
    expect(ours()).toEqual([]);
  });

  it("programme les rappels dès que la permission est accordée", async () => {
    const { syncNativeReminders, requestNativePermission, getNativePermission } = await load();
    fake.state.permission = "prompt";
    await syncNativeReminders();
    expect(await getNativePermission()).toBe("default");
    expect(ours()).toEqual([]);

    expect(await requestNativePermission()).toBe("granted");
    await syncNativeReminders();
    expect(ours()).toHaveLength(3);
  });

  it("ignore une heure invalide ou un rappel refusé sans bloquer les autres", async () => {
    const { syncNativeReminders, reminders } = await load();
    reminders.saveReminders([
      { id: "a", title: "Trop tard", time: "25:99", enabled: true },
      { id: "b", title: "Sans heure", time: "", enabled: true },
      { id: "c", title: "N'importe quoi", time: "midi", enabled: true },
      { id: "d", title: "Refusé par le téléphone", time: "07:00", enabled: true },
      { id: "e", title: "Valide", time: "07:30", enabled: true },
      { id: "f", title: "Minuit", time: "0:00", enabled: true },
    ]);
    fake.state.failBody = "Refusé par le téléphone";
    await syncNativeReminders();
    expect(ours().map((n) => n.body).sort()).toEqual(["Minuit", "Valide"]);
    expect(byBody("Minuit").schedule.on).toEqual({ hour: 0, minute: 0 });
  });

  it("reprogramme dans la nouvelle langue quand la langue change", async () => {
    const { startNativeReminders, syncNativeReminders, reminders, i18n } = await load();
    reminders.saveReminders([
      ...reminders.DEFAULT_REMINDERS,
      { id: "perso", title: "Mes vitamines", time: "12:00", enabled: true },
    ]);
    const stop = startNativeReminders(() => undefined);
    await syncNativeReminders();
    expect(byBody("Suppléments du matin")).toBeDefined();

    await i18n.changeLanguage("en");
    await syncNativeReminders();
    expect(ours()).toHaveLength(4);
    ours().forEach((n) => expect(n.title).toBe(i18n.t("reminders.notifTitle", { lng: "en" })));
    expect(byBody(i18n.t("reminders.defaults.morning", { lng: "en" }))).toBeDefined();
    expect(byBody("Suppléments du matin")).toBeUndefined();
    // Un titre saisi par l'utilisateur reste tel quel
    expect(byBody("Mes vitamines")).toBeDefined();
    expect(fake.state.channels[0].name).toBe("Reminders");
    stop();
  });

  it("se resynchronise au démarrage, quand les rappels changent et au retour au premier plan", async () => {
    const { startNativeReminders, syncNativeReminders, reminders } = await load();
    const stop = startNativeReminders(() => undefined);
    await syncNativeReminders();
    expect(ours()).toHaveLength(3);

    // Événement hero-reminders-changed (émis par saveReminders)
    reminders.saveReminders(reminders.DEFAULT_REMINDERS.slice(0, 1));
    await vi.waitFor(() => expect(ours()).toHaveLength(1));

    // Retour au premier plan : permission retirée entre-temps dans les réglages
    await flush();
    fake.state.permission = "denied";
    await vi.waitFor(() => expect(fake.state.appListeners.appStateChange).toBeDefined());
    fake.state.appListeners.appStateChange({ isActive: true });
    await vi.waitFor(() => expect(ours()).toEqual([]));

    stop();
    await flush();
    expect(fake.state.listeners.localNotificationActionPerformed).toBeUndefined();
    expect(fake.state.appListeners.appStateChange).toBeUndefined();
  });

  it("suit l'import d'une sauvegarde et l'effacement des données", async () => {
    const { syncNativeReminders, storage } = await load();
    await syncNativeReminders();

    storage.importBackup({
      app: "ulysse",
      version: 1,
      exportedAt: "",
      data: {
        "longevity-reminders": JSON.stringify([
          { id: "x1", title: "Importé", time: "06:15", enabled: true },
          { id: "x2", title: "Importé éteint", time: "06:30", enabled: false },
        ]),
      },
    });
    await syncNativeReminders();
    expect(ours().map((n) => n.body)).toEqual(["Importé"]);
    expect(byBody("Importé").schedule.on).toEqual({ hour: 6, minute: 15 });

    // Sauvegarde où les rappels étaient coupés
    storage.importBackup({
      app: "ulysse",
      version: 1,
      exportedAt: "",
      data: { "hero-reminders-enabled": "false" },
    });
    await syncNativeReminders();
    expect(ours()).toEqual([]);

    // Effacement : l'appli repart avec ses trois rappels par défaut
    storage.clearAppData();
    await syncNativeReminders();
    expect(ours().map((n) => n.body).sort()).toEqual(["Session sport", "Suppléments du matin", "Tisane"]);
  });

  it("n'envoie jamais deux notifications pour un rappel, même avec des demandes simultanées", async () => {
    const { syncNativeReminders, reminders } = await load();
    fake.state.delay = 2;
    const runs: Promise<void>[] = [];
    for (let i = 0; i < 6; i++) {
      // La dernière demande l'emporte : l'état final est celui du dernier enregistrement
      reminders.saveReminders([
        { id: "1", title: "Suppléments du matin", time: `0${i}:00`, enabled: true },
        { id: "z", title: "Perso", time: "10:10", enabled: i % 2 === 1 },
      ]);
      runs.push(syncNativeReminders());
    }
    await Promise.all(runs);

    expect(ours().map((n) => n.body).sort()).toEqual(["Perso", "Suppléments du matin"]);
    expect(byBody("Suppléments du matin").schedule.on).toEqual({ hour: 5, minute: 0 });
    expect(new Set(ours().map((n) => n.id)).size).toBe(ours().length);
    // Les demandes dépassées sont sautées au lieu de s'exécuter toutes
    expect(fake.state.calls.filter((c) => c === "channel").length).toBeLessThan(6);

    // Une deuxième synchronisation identique ne crée pas de doublon
    await syncNativeReminders();
    expect(ours()).toHaveLength(2);
  });

  it("ouvre Aujourd'hui quand on touche une notification d'Ulysse", async () => {
    const { startNativeReminders, syncNativeReminders } = await load();
    const onOpenToday = vi.fn();
    const stop = startNativeReminders(onOpenToday);
    await syncNativeReminders();
    await flush();
    const tap = fake.state.listeners.localNotificationActionPerformed;
    tap({ actionId: "tap", notification: FOREIGN });
    expect(onOpenToday).not.toHaveBeenCalled();
    tap({ actionId: "tap", notification: ours()[0] });
    expect(onOpenToday).toHaveBeenCalledTimes(1);
    stop();
  });
});

describe("identifiants des notifications", () => {
  it("sont stables, positifs, sur 32 bits signés et sans collision", async () => {
    const { nativeReminderIds } = await load();
    const list = ["1", "2", "3", ...Array.from({ length: 3000 }, (_, i) => String(1766426000000 + i * 37))];
    const ids = nativeReminderIds(list);
    const values = [...ids.values()];
    expect(new Set(values).size).toBe(list.length);
    values.forEach((id) => {
      expect(Number.isInteger(id) && id > 0 && id <= 2147483647).toBe(true);
    });
    // Même numéro quel que soit l'ordre de la liste, et d'un lancement à l'autre
    const shuffled = nativeReminderIds([...list].reverse());
    list.forEach((id) => expect(shuffled.get(id)).toBe(ids.get(id)));
    expect(nativeReminderIds(["2"]).get("2")).toBe(nativeReminderIds(["2", "9"]).get("2"));
  });

  it("valide les heures", async () => {
    const { parseReminderTime } = await load();
    expect(parseReminderTime("08:05")).toEqual({ hour: 8, minute: 5 });
    expect(parseReminderTime("23:59")).toEqual({ hour: 23, minute: 59 });
    ["24:00", "12:60", "", "abc", "8h", null, undefined, 800].forEach((value) =>
      expect(parseReminderTime(value)).toBeNull()
    );
  });
});

describe("projet Android", () => {
  it("porte la même version que celle affichée dans l'appli", () => {
    expect(gradle).toContain(`versionName "${APP_VERSION}"`);
    expect(gradle).toContain("versionCode 1");
    expect(gradle).toContain('applicationId "so.outspan.ulysse"');
  });

  it("déclare les notifications, sans alarme exacte ni sauvegarde Google", () => {
    expect(manifest).toContain('android:launchMode="singleTop"');
    expect(manifest).toContain('<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />');
    expect(manifest).toContain('android:allowBackup="false"');
    expect(manifest).toContain('android:dataExtractionRules="@xml/data_extraction_rules"');
    const exact = manifest.split("\n").filter((line) => line.includes("EXACT_ALARM\""));
    expect(exact.length).toBe(2);
    exact.forEach((line) => expect(line).toContain('tools:node="remove"'));
  });
});
