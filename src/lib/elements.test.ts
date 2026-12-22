import { beforeEach, describe, expect, it } from "vitest";
import { loadElementLabels, loadHiddenElements, setElementHidden, setElementLabel } from "@/lib/elements";
import { emptyDay, loadDayState, saveDayState } from "@/lib/day";

describe("renommer un élément par défaut", () => {
  beforeEach(() => localStorage.clear());

  it("garde les noms d'origine tant que rien n'est renommé", () => {
    expect(loadElementLabels().pushups).toBe("Pompes");
  });

  it("change seulement le nom affiché, pas le masquage ni les autres éléments", () => {
    setElementHidden("pushups", true);
    setElementLabel("pushups", "  Pompes diamant  ");
    expect(loadElementLabels().pushups).toBe("Pompes diamant");
    expect(loadElementLabels().abs).toBe("Abdos");
    expect(loadHiddenElements()).toEqual(["pushups"]);
  });

  it("un nom vide rétablit le nom d'origine", () => {
    setElementLabel("bike", "Rameur");
    setElementLabel("bike", "   ");
    expect(loadElementLabels().bike).toBe("Vélo");
  });

  it("ignore des noms enregistrés corrompus", () => {
    localStorage.setItem("hero-element-labels", "{pas du json");
    expect(loadElementLabels().squats).toBe("Squats");
    localStorage.setItem("hero-element-labels", JSON.stringify({ squats: 12, inconnu: "x" }));
    expect(loadElementLabels().squats).toBe("Squats");
  });
});

describe("compteur personnalisé sur la journée", () => {
  beforeEach(() => localStorage.clear());

  it("retrouve sa valeur après rechargement et repart de zéro le lendemain", () => {
    const items = [{ id: "t1", label: "Tractions", goal: 50 }];
    saveDayState("2026-12-22", { ...emptyDay(), counterValues: { t1: 30 } }, items, []);
    expect(loadDayState(new Date(2026, 11, 22, 18)).counterValues).toEqual({ t1: 30 });
    expect(loadDayState(new Date(2026, 11, 23, 8)).counterValues).toEqual({});
  });

  it("est noté comme fait dans l'historique seulement une fois l'objectif atteint", () => {
    const items = [{ id: "t1", label: "Tractions", goal: 50 }];
    saveDayState("2026-12-22", { ...emptyDay(), counterValues: { t1: 30 } }, items, []);
    expect(JSON.parse(localStorage.getItem("longevity-2026-12-22")).customExercises[0].checked).toBe(false);
    saveDayState("2026-12-22", { ...emptyDay(), counterValues: { t1: 50 } }, items, []);
    expect(JSON.parse(localStorage.getItem("longevity-2026-12-22")).customExercises[0].checked).toBe(true);
  });
});
