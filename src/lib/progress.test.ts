import { describe, expect, it } from "vitest";
import { computeProgress } from "@/lib/progress";
import { emptyDay } from "@/lib/day";

const goals = { pushups: 200, abs: 100, squats: 100, bikeDuration: 20 };
const base = { goals, customExercises: [], customSupplements: [] };

describe("pourcentage du jour", () => {
  it("compte les compteurs au prorata (100/200 pompes = une demi-action)", () => {
    const p = computeProgress({ ...base, hidden: [], day: { ...emptyDay(), pushups: 100 } });
    expect(p.totalTasks).toBe(9);
    expect(p.doneTasks).toBe(0.5);
    expect(p.sportPct).toBe(10);
  });

  it("ne compte plus les éléments masqués", () => {
    const day = { ...emptyDay(), pushups: 200, footing: true };
    const all = computeProgress({ ...base, hidden: [], day });
    expect(all.totalTasks).toBe(9);
    expect(all.dayProgress).toBe(22);

    const some = computeProgress({
      ...base,
      hidden: ["abs", "squats", "bike", "antioxidantTea"],
      day,
    });
    expect(some.totalTasks).toBe(5);
    expect(some.sportPct).toBe(100);
    expect(some.dayProgress).toBe(40);
  });

  it("ignore ce qui a été fait sur un élément masqué", () => {
    const day = { ...emptyDay(), squats: 100 };
    const p = computeProgress({ ...base, hidden: ["squats"], day });
    expect(p.doneTasks).toBe(0);
  });
});

describe("compteurs personnalisés", () => {
  const tractions = { id: "t1", label: "Tractions", goal: 50 };

  it("comptent au prorata de leur objectif (25/50 = une demi-action)", () => {
    const day = { ...emptyDay(), counterValues: { t1: 25 } };
    const p = computeProgress({ goals, hidden: [], day, customExercises: [tractions], customSupplements: [] });
    expect(p.totalTasks).toBe(10);
    expect(p.doneTasks).toBe(0.5);
  });

  it("sont plafonnés à une action même au-delà de l'objectif", () => {
    const day = { ...emptyDay(), counterValues: { t1: 80 } };
    const p = computeProgress({ goals, hidden: [], day, customExercises: [tractions], customSupplements: [] });
    expect(p.doneTasks).toBe(1);
  });

  it("un élément sans objectif reste une case à cocher", () => {
    const day = { ...emptyDay(), exerciseChecked: { g1: true }, counterValues: { g1: 999 } };
    const p = computeProgress({
      goals, hidden: [], day,
      customExercises: [{ id: "g1", label: "Gainage" }], customSupplements: [],
    });
    expect(p.doneTasks).toBe(1);
  });
});
