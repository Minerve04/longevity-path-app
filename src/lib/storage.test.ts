import { beforeEach, describe, expect, it } from "vitest";
import { buildBackup, clearAppData, importBackup, parseBackup } from "@/lib/storage";
import { DEFAULT_REMINDERS, ensureDefaultReminders, loadReminders, saveReminders } from "@/lib/reminders";

describe("données de l'appli", () => {
  beforeEach(() => localStorage.clear());

  it("n'efface que les clés de l'appli", () => {
    localStorage.setItem("hero-goals", "{}");
    localStorage.setItem("longevity-2026-12-22", "{}");
    localStorage.setItem("autre-site", "à garder");
    clearAppData();
    expect(localStorage.getItem("hero-goals")).toBeNull();
    expect(localStorage.getItem("longevity-2026-12-22")).toBeNull();
    expect(localStorage.getItem("autre-site")).toBe("à garder");
  });

  it("exporte puis réimporte toutes les clés de l'appli, et elles seules", () => {
    localStorage.setItem("hero-goals", '{"pushups":150}');
    localStorage.setItem("longevity-2026-12-22", '{"pushups":40}');
    localStorage.setItem("autre-site", "x");
    const text = JSON.stringify(buildBackup());

    clearAppData();
    localStorage.setItem("hero-history", "ancien");
    const parsed = parseBackup(text);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) importBackup(parsed.backup);

    expect(localStorage.getItem("hero-goals")).toBe('{"pushups":150}');
    expect(localStorage.getItem("longevity-2026-12-22")).toBe('{"pushups":40}');
    expect(localStorage.getItem("hero-history")).toBeNull();
    expect(localStorage.getItem("autre-site")).toBe("x");
  });

  it("refuse un fichier invalide", () => {
    expect(parseBackup("pas du json").ok).toBe(false);
    expect(parseBackup('{"foo":1}').ok).toBe(false);
    expect(parseBackup('{"app":"ulysse","version":1,"data":{}}').ok).toBe(false);
    expect(parseBackup('{"app":"ulysse","version":1,"data":{"autre-site":"x"}}').ok).toBe(false);
    expect(parseBackup('{"app":"ulysse","version":1,"data":{"hero-goals":{"a":1}}}').ok).toBe(false);
  });
});

describe("rappels par défaut", () => {
  beforeEach(() => localStorage.clear());

  it("crée les trois rappels à la première ouverture, sans les recréer s'ils sont supprimés", () => {
    ensureDefaultReminders();
    expect(loadReminders().map((r) => r.time)).toEqual(["08:00", "09:00", "20:00"]);
    expect(JSON.parse(localStorage.getItem("longevity-reminders")!)).toEqual(DEFAULT_REMINDERS);

    saveReminders([]);
    ensureDefaultReminders();
    expect(loadReminders()).toEqual([]);
  });
});
