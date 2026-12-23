import { beforeEach, describe, expect, it } from "vitest";
import { ensureStarterSetup, STARTER_GOALS } from "@/lib/starter";
import { loadGoals } from "@/lib/goals";

describe("réglages de départ", () => {
  beforeEach(() => localStorage.clear());

  it("donne des objectifs atteignables à un nouveau venu", () => {
    ensureStarterSetup(0);
    expect(loadGoals()).toEqual(STARTER_GOALS);
  });

  it("ne touche pas aux objectifs de quelqu'un qui avait déjà des données", () => {
    localStorage.setItem("hero-goals", JSON.stringify({ pushups: 200, abs: 100, squats: 100, bikeDuration: 20 }));
    ensureStarterSetup(0);
    expect(loadGoals().pushups).toBe(200);
  });
});
