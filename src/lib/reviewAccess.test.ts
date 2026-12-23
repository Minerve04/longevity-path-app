import { beforeEach, describe, expect, it } from "vitest";
import { hasReviewAccess, matchesCode, tryReviewCode } from "@/lib/reviewAccess";

// Empreinte SHA-256 de « EXEMPLE-123 », un code de test sans valeur.
const SAMPLE_SHA256 = "05742f7b5a2bbaf588d51e078d8c7fa36e13ee049b2e79389c672933f028fd22";

describe("code d'accès pour l'examen", () => {
  beforeEach(() => localStorage.clear());

  it("refuse un mauvais code et n'ouvre rien", async () => {
    expect(await tryReviewCode("NIMPORTE")).toBe(false);
    expect(await tryReviewCode("ulysse-review-2027")).toBe(false);
    expect(await tryReviewCode("   ")).toBe(false);
    expect(hasReviewAccess()).toBe(false);
  });

  it("reconnaît un code même mal tapé (espaces, minuscules)", async () => {
    expect(await matchesCode("  exemple-123 ", SAMPLE_SHA256)).toBe(true);
    expect(await matchesCode("EXEMPLE-124", SAMPLE_SHA256)).toBe(false);
  });
});
