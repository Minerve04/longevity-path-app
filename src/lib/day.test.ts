import { beforeEach, describe, expect, it } from "vitest";
import { getDailyKey, loadDayState, saveDayState, emptyDay } from "@/lib/day";

const filledDay = () => ({
  ...emptyDay(),
  pushups: 120,
  footing: true,
  supplements: { codLiverOil: true, pumpkinOil: false, garlicCapsule: true, antioxidantTea: false },
  activeCure: "detox",
  cureTasks: [{ id: "cure-0", label: "Jus de citron" }],
  cureChecked: { "cure-0": true },
});

describe("clé du jour", () => {
  beforeEach(() => localStorage.clear());

  it("utilise la date locale, même juste après minuit", () => {
    // 00:30 heure locale le 23 : la journée est bien le 23
    expect(getDailyKey(new Date(2026, 11, 23, 0, 30))).toBe("longevity-2026-12-23");
    expect(getDailyKey(new Date(2026, 11, 22, 23, 59))).toBe("longevity-2026-12-22");
  });
});

describe("passage à un nouveau jour", () => {
  beforeEach(() => localStorage.clear());

  it("repart de zéro en gardant la cure active, sans toucher à la veille", () => {
    saveDayState("2026-12-22", filledDay(), [], []);
    const before = localStorage.getItem("longevity-2026-12-22");

    const next = loadDayState(new Date(2026, 11, 23, 0, 5));

    expect(next.pushups).toBe(0);
    expect(next.footing).toBe(false);
    expect(Object.values(next.supplements).some(Boolean)).toBe(false);
    expect(next.cureChecked).toEqual({});
    expect(next.activeCure).toBe("detox");
    expect(next.cureTasks).toEqual([{ id: "cure-0", label: "Jus de citron" }]);
    expect(localStorage.getItem("longevity-2026-12-22")).toBe(before);
  });

  it("recharge les données déjà enregistrées pour le jour", () => {
    saveDayState("2026-12-23", filledDay(), [], []);
    expect(loadDayState(new Date(2026, 11, 23, 9, 0)).pushups).toBe(120);
  });

  it("ignore des données du jour corrompues", () => {
    localStorage.setItem("longevity-2026-12-23", "{pas du json");
    expect(loadDayState(new Date(2026, 11, 23, 9, 0)).pushups).toBe(0);
  });
});
