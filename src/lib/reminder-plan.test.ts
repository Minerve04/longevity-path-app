import { describe, expect, it } from "vitest";
import { planReminders } from "@/lib/reminder-plan";

const r = (id: string, time: string, enabled = true) => ({ id, title: id, time, enabled });
const now = new Date(2026, 11, 22, 12, 0);

describe("planReminders", () => {
  it("saute les heures passées aujourd'hui et couvre les jours suivants", () => {
    const plan = planReminders([r("matin", "08:00"), r("soir", "20:00")], now, () => false);
    expect(plan[0].reminder.id).toBe("soir");
    expect(plan[0].at).toEqual(new Date(2026, 11, 22, 20, 0));
    expect(plan[1].at).toEqual(new Date(2026, 11, 23, 8, 0));
    expect(plan).toHaveLength(59);
  });

  it("ne rappelle pas aujourd'hui ce qui est déjà fait", () => {
    const plan = planReminders([r("soir", "20:00")], now, () => true);
    expect(plan[0].at).toEqual(new Date(2026, 11, 23, 20, 0));
  });

  it("respecte la limite d'iOS, avec des identifiants uniques", () => {
    const many = Array.from({ length: 25 }, (_, i) => r(String(i), "20:00"));
    const plan = planReminders(many, now, () => false);
    expect(plan.length).toBeLessThanOrEqual(60);
    expect(new Set(plan.map((p) => p.id)).size).toBe(plan.length);
  });

  it("ignore les rappels désactivés ou mal formés", () => {
    expect(planReminders([r("a", "20:00", false), r("b", "?")], now, () => false)).toEqual([]);
  });

  it("garde l'heure affichée au changement d'heure", () => {
    const plan = planReminders([r("matin", "08:00")], new Date(2026, 9, 24, 12, 0), () => false);
    plan.forEach((p) => expect(p.at.getHours()).toBe(8));
  });
});
