import { beforeEach, describe, expect, it } from "vitest";
import {
  APPLIED_KEY,
  emptyActivity,
  mergeActivity,
  summarizeWorkouts,
  takeNewActivity,
} from "@/lib/health";

describe("summarizeWorkouts", () => {
  it("additionne la course et le vélo du jour, en km", () => {
    const activity = summarizeWorkouts([
      { workoutType: "running", totalDistance: 5230 },
      { workoutType: "runningTreadmill", totalDistance: 2000 },
      { workoutType: "cycling", totalDistance: 18456 },
      { workoutType: "yoga", totalDistance: 0 },
    ]);
    expect(activity).toMatchObject({ run: true, runKm: 7.23, bike: true, bikeKm: 18.46 });
  });

  it("compte une séance sans distance comme faite, à 0 km", () => {
    const activity = summarizeWorkouts([{ workoutType: "bikingStationary" }]);
    expect(activity).toMatchObject({ run: false, runKm: 0, bike: true, bikeKm: 0 });
  });

  it("ignore les autres sports", () => {
    expect(summarizeWorkouts([{ workoutType: "walking", totalDistance: 3000 }])).toEqual(emptyActivity());
  });
});

describe("mergeActivity", () => {
  const day = { footing: false, footingKm: 0, bikeComplete: false, bikeKm: 0 };

  it("coche et remplit les km", () => {
    const next = mergeActivity(day, { ...emptyActivity(), run: true, runKm: 6.4 });
    expect(next).toEqual({ footing: true, footingKm: 6.4, bikeComplete: false, bikeKm: 0 });
  });

  it("ne décoche rien et garde une distance saisie à la main", () => {
    const manual = { footing: true, footingKm: 10, bikeComplete: true, bikeKm: 0 };
    const next = mergeActivity(manual, { ...emptyActivity(), run: true, runKm: 6.4 });
    expect(next).toEqual(manual);
  });
});

describe("takeNewActivity", () => {
  beforeEach(() => localStorage.clear());

  it("ne reprend une séance qu'une fois par jour", () => {
    const run = { ...emptyActivity(), run: true, runKm: 5 };
    expect(takeNewActivity("2026-12-23", run).run).toBe(true);
    // Décochée à la main entre-temps : la synchro suivante ne la recoche pas
    expect(takeNewActivity("2026-12-23", run).run).toBe(false);
    // Le vélo arrivé plus tard est bien repris
    const both = { ...run, bike: true, bikeKm: 12 };
    expect(takeNewActivity("2026-12-23", both)).toMatchObject({ run: false, bike: true, bikeKm: 12 });
  });

  it("repart de zéro le lendemain", () => {
    const run = { ...emptyActivity(), run: true, runKm: 5 };
    takeNewActivity("2026-12-23", run);
    expect(takeNewActivity("2026-12-24", run).run).toBe(true);
  });

  it("supporte une valeur enregistrée illisible", () => {
    localStorage.setItem(APPLIED_KEY, "{oops");
    expect(takeNewActivity("2026-12-23", { ...emptyActivity(), bike: true }).bike).toBe(true);
  });
});
