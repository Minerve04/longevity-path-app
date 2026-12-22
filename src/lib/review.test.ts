import { beforeEach, describe, expect, it } from "vitest";
import { REVIEW_KEY, shouldAskForReview } from "@/lib/review";

describe("demande d'avis", () => {
  beforeEach(() => localStorage.clear());

  it("attend 7 jours de série, sur téléphone seulement, et une seule fois", () => {
    expect(shouldAskForReview(6, true)).toBe(false);
    expect(shouldAskForReview(7, false)).toBe(false);
    expect(shouldAskForReview(7, true)).toBe(true);
    localStorage.setItem(REVIEW_KEY, "2026-12-22");
    expect(shouldAskForReview(30, true)).toBe(false);
  });
});
