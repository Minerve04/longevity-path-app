import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, waitFor } from "@testing-library/react";

const env = vi.hoisted(() => ({ native: false, permission: "granted", pluginLoads: 0 }));

vi.mock("@capacitor/core", () => ({
  Capacitor: {
    isNativePlatform: () => env.native,
    getPlatform: () => (env.native ? "android" : "web"),
  },
}));
vi.mock("@capacitor/local-notifications", () => {
  env.pluginLoads++;
  return { LocalNotifications: { checkPermissions: async () => ({ display: env.permission }) } };
});
vi.mock("sonner", () => ({ toast: vi.fn() }));

import { toast } from "sonner";
import { ReminderRunner } from "@/components/ReminderRunner";
import { hasFiredToday, saveReminders } from "@/lib/reminders";

const created: string[] = [];
class WebNotification {
  static permission = "granted";
  onclick: unknown = null;
  constructor(_title: string, options?: NotificationOptions) {
    created.push(options?.body ?? "");
  }
  close() {}
}

const dueNow = () => {
  const now = new Date();
  const time = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  saveReminders([{ id: "perso", title: "Boire de l'eau", time, enabled: true }]);
};

beforeEach(() => {
  localStorage.clear();
  created.length = 0;
  vi.mocked(toast).mockClear();
  env.native = false;
  env.permission = "granted";
  vi.stubGlobal("Notification", WebNotification);
  dueNow();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("rappel dû, appli ouverte", () => {
  it("web : comportement inchangé, une notification du navigateur", async () => {
    render(<ReminderRunner />);
    expect(created).toEqual(["Boire de l'eau"]);
    expect(hasFiredToday("perso")).toBe(true);
    expect(env.pluginLoads).toBe(0);
  });

  it("appli mobile : aucune notification ni rappel visuel en plus de celle du téléphone", async () => {
    env.native = true;
    render(<ReminderRunner />);
    await waitFor(() => expect(env.pluginLoads).toBe(1));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(created).toEqual([]);
    expect(toast).not.toHaveBeenCalled();
    expect(hasFiredToday("perso")).toBe(true);
  });

  it("appli mobile, notifications refusées : seulement le rappel visuel dans l'appli", async () => {
    env.native = true;
    env.permission = "denied";
    render(<ReminderRunner />);
    await waitFor(() => expect(toast).toHaveBeenCalledTimes(1));
    expect(created).toEqual([]);
  });
});
