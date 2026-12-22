import { describe, expect, it } from "vitest";
import { barClass, dayClass, dayLevel } from "@/lib/scale";

describe("échelle de réussite", () => {
  it("fonce avec la progression et réserve le vert plein à 100 %", () => {
    expect([0, 1, 24, 25, 50, 75, 99, 100].map(dayLevel)).toEqual([0, 1, 1, 2, 3, 4, 4, 5]);
    expect(dayClass(100)).toContain("bg-success-5");
    expect(dayClass(99)).not.toContain("bg-success-5");
  });

  it("garde des barres visibles même quand la progression est faible", () => {
    expect(barClass(5)).toBe("bg-success-3");
    expect(barClass(100)).toBe("bg-success-5");
  });
});
