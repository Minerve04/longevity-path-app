import { beforeEach, describe, expect, it } from "vitest";
import { hasReviewAccess, tryReviewCode } from "@/lib/reviewAccess";

describe("code d'accès pour l'examen", () => {
  beforeEach(() => localStorage.clear());

  it("refuse un mauvais code et accepte le bon, même mal tapé", async () => {
    expect(await tryReviewCode("NIMPORTE")).toBe(false);
    expect(hasReviewAccess()).toBe(false);
    expect(await tryReviewCode("  ulysse-review-2027 ")).toBe(true);
    expect(hasReviewAccess()).toBe(true);
  });
});
