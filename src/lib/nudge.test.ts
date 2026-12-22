import { beforeEach, describe, expect, it } from "vitest";
import { emptyDay, saveDayState } from "@/lib/day";
import {
  daysWithoutExercise,
  dismissNudgeToday,
  isExerciseDay,
  planNudges,
  setNudgeEnabled,
  shouldShowNudge,
} from "@/lib/nudge";

const at = (d: number, h = 10) => new Date(2026, 11, d, h);
const save = (d: number, day = emptyDay()) =>
  saveDayState(`2026-12-${String(d).padStart(2, "0")}`, day, [], []);

describe("relance douce", () => {
  beforeEach(() => localStorage.clear());

  it("compte toute séance, même petite, mais pas les compléments", () => {
    expect(isExerciseDay(emptyDay())).toBe(false);
    expect(isExerciseDay({ ...emptyDay(), squats: 10 })).toBe(true);
    expect(isExerciseDay({ ...emptyDay(), bikeKm: 5 })).toBe(true);
    expect(isExerciseDay({ ...emptyDay(), counterValues: { water: 3 } }, [])).toBe(false);
    expect(isExerciseDay({ ...emptyDay(), counterValues: { gainage: 2 } }, ["gainage"])).toBe(true);
  });

  it("ne dit rien tant que l'appli n'a rien enregistré", () => {
    expect(daysWithoutExercise(at(22))).toBeNull();
    expect(planNudges(at(22))).toEqual([]);
  });

  it("programme 3 puis 7 jours après la dernière séance, à 18 h, et rien au-delà", () => {
    save(10, { ...emptyDay(), pushups: 20 });
    save(11);
    expect(planNudges(at(11)).map((n) => n.at)).toEqual([at(13, 18), at(17, 18)]);
    expect(planNudges(at(14)).map((n) => n.days)).toEqual([7]);
    expect(planNudges(at(18))).toEqual([]);
  });

  it("repart de zéro dès qu'on refait du sport", () => {
    save(10, { ...emptyDay(), pushups: 20 });
    save(14, { ...emptyDay(), footing: true });
    expect(daysWithoutExercise(at(14))).toBe(0);
    expect(planNudges(at(14))[0].at).toEqual(at(17, 18));
  });

  it("montre le mot à partir de 3 jours, se ferme pour la journée et se désactive", () => {
    save(10, { ...emptyDay(), abs: 10 });
    expect(shouldShowNudge(at(12))).toBeNull();
    expect(shouldShowNudge(at(13))).toBe(3);
    dismissNudgeToday(at(13));
    expect(shouldShowNudge(at(13))).toBeNull();
    expect(shouldShowNudge(at(14))).toBe(4);
    setNudgeEnabled(false);
    expect(shouldShowNudge(at(14))).toBeNull();
  });
});
