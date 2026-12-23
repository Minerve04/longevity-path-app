import { beforeEach, describe, expect, it } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import i18n from "@/i18n";
import { CATALOG, catalogLabel, displayItemLabel, searchCatalog } from "@/lib/catalog";
import { ensureStarterSetup, STARTER_KEY } from "@/lib/starter";
import { loadHiddenElements } from "@/lib/elements";
import { loadReminders } from "@/lib/reminders";
import { AddItemModal } from "@/components/AddItemModal";

describe("catalogue de suggestions", () => {
  beforeEach(async () => {
    localStorage.clear();
    await i18n.changeLanguage("fr");
  });

  it("a un nom dans les quatre langues pour chaque suggestion", () => {
    for (const lng of ["fr", "en", "de", "es"]) {
      for (const item of CATALOG) {
        const label = catalogLabel(item.key, lng);
        expect(label, `${lng} ${item.key}`).not.toContain("catalog.");
      }
      const names = CATALOG.map((item) => catalogLabel(item.key, lng).toLowerCase());
      expect(new Set(names).size, lng).toBe(names.length);
    }
  });

  it("cherche sans tenir compte des accents ni des majuscules", () => {
    expect(searchCatalog("exercise", "ETIREM").map((i) => i.key)).toEqual(["stretching"]);
    expect(searchCatalog("supplement", "vitamine").map((i) => i.key)).toEqual(["vitaminD", "multivitamin", "vitaminC"]);
    expect(searchCatalog("exercise", "eau")).toEqual([]);
  });

  it("traduit un élément du catalogue tant qu'il n'est pas renommé", async () => {
    await i18n.changeLanguage("de");
    expect(displayItemLabel("Verres d'eau")).toBe("Gläser Wasser");
    expect(displayItemLabel("Mon gainage du soir")).toBe("Mon gainage du soir");
    // anciennes journées sans nom enregistré : pas de plantage des statistiques
    expect(displayItemLabel(undefined)).toBe("");
  });
});

describe("réglages de départ", () => {
  beforeEach(async () => {
    localStorage.clear();
    await i18n.changeLanguage("fr");
  });

  it("donne un départ neutre à une première ouverture", () => {
    ensureStarterSetup(1000);
    expect(localStorage.getItem(STARTER_KEY)).toBe("v2");
    expect(loadHiddenElements()).toEqual(["codLiverOil", "pumpkinOil", "garlicCapsule"]);
    const nutrition = JSON.parse(localStorage.getItem("hero-custom-supplements")!);
    expect(nutrition).toEqual([
      { id: "1000", label: "Verres d'eau", goal: 8 },
      { id: "1001", label: "Fruits et légumes", goal: 5 },
      { id: "1002", label: "Pas de sucre ajouté" },
    ]);
    expect(loadReminders().map((r) => r.id)).toEqual(["2", "3"]);
  });

  it("ne touche à rien chez quelqu'un qui a déjà des données, ni deux fois", () => {
    localStorage.setItem("longevity-2026-12-01", "{}");
    ensureStarterSetup();
    expect(localStorage.getItem(STARTER_KEY)).toBe("v1");
    expect(loadHiddenElements()).toEqual([]);
    expect(localStorage.getItem("hero-custom-supplements")).toBeNull();
    expect(loadReminders().map((r) => r.id)).toEqual(["1", "2", "3"]);
    localStorage.removeItem("longevity-2026-12-01");
    ensureStarterSetup();
    expect(localStorage.getItem(STARTER_KEY)).toBe("v1");
  });
});

describe("ajout depuis les suggestions", () => {
  beforeEach(async () => {
    localStorage.clear();
    await i18n.changeLanguage("fr");
  });

  const open = (added: { label: string; goal?: number }[], existing: string[] = []) => {
    render(<AddItemModal type="exercise" existing={existing} onAdd={(label, goal) => added.push({ label, goal })} />);
    fireEvent.click(screen.getByRole("button", { name: /Ajouter un exercice/ }));
  };

  it("ajoute une suggestion en un geste, avec son objectif", () => {
    const added: { label: string; goal?: number }[] = [];
    open(added);
    fireEvent.change(screen.getByLabelText("Rechercher une suggestion"), { target: { value: "fent" } });
    fireEvent.click(screen.getByRole("button", { name: "Ajouter Fentes" }));
    expect(added).toEqual([{ label: "Fentes", goal: 50 }]);
  });

  it("marque ce qui est déjà là et permet de créer le sien", () => {
    const added: { label: string; goal?: number }[] = [];
    open(added, ["Yoga"]);
    expect(screen.getByRole("button", { name: "Yoga, Déjà ajouté" })).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Rechercher une suggestion"), { target: { value: "Paddle" } });
    fireEvent.click(screen.getByRole("button", { name: "Créer « Paddle »" }));
    expect(screen.getByDisplayValue("Paddle")).toBeInTheDocument();
  });
});
