import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { PremiumLink } from "@/components/PremiumLink";
import { PremiumProvider } from "@/components/PremiumProvider";
import { PREMIUM_UNAVAILABLE, usePremium } from "@/hooks/usePremium";
import { APPLE_STANDARD_TERMS_URL, PREMIUM_FEATURES, getTermsUrl, shouldShowPremiumLink } from "@/lib/premium";

const premium = vi.hoisted(() => ({ status: "ready" }));
vi.mock("@/hooks/usePremium", async (original) => {
  const actual = await original<typeof import("@/hooks/usePremium")>();
  return { ...actual, usePremium: vi.fn(() => ({ ...actual.PREMIUM_UNAVAILABLE, status: premium.status })) };
});

describe("lien « Ulysse Premium » dans Paramètres", () => {
  it("reste masqué tant que PREMIUM_FEATURES est vide, même si les achats sont prêts", () => {
    expect(PREMIUM_FEATURES).toEqual([]);
    premium.status = "ready";
    render(
      <MemoryRouter>
        <PremiumLink />
      </MemoryRouter>
    );
    expect(usePremium).toHaveBeenCalled();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("n'apparaîtrait que si les achats sont prêts ET qu'il y a des avantages", () => {
    const features = [{ id: "exemple", textKey: "premium.title" }];
    expect(shouldShowPremiumLink("ready", features)).toBe(true);
    expect(shouldShowPremiumLink("ready", [])).toBe(false);
    expect(shouldShowPremiumLink("loading", features)).toBe(false);
    expect(shouldShowPremiumLink("unavailable", features)).toBe(false);
    expect(shouldShowPremiumLink("error", features)).toBe(false);
  });
});

describe("version web", () => {
  it("le provider annonce des achats indisponibles et rien de premium", async () => {
    const actual = await vi.importActual<typeof import("@/hooks/usePremium")>("@/hooks/usePremium");
    const Probe = () => {
      const value = actual.usePremium();
      return <p>{`${value.status}/${value.isPremium}/${value.offering === null}`}</p>;
    };
    render(
      <PremiumProvider>
        <Probe />
      </PremiumProvider>
    );
    expect(screen.getByText("unavailable/false/true")).toBeInTheDocument();
    expect(PREMIUM_UNAVAILABLE.isPremium).toBe(false);
    expect(Object.keys(localStorage).filter((key) => /premium/i.test(key))).toEqual([]);
  });
});

describe("lien vers les conditions", () => {
  it("iOS : conditions standard d'Apple par défaut ; Android : seulement si une adresse est fournie", () => {
    expect(getTermsUrl("ios", "")).toBe(APPLE_STANDARD_TERMS_URL);
    expect(getTermsUrl("android", "")).toBeNull();
    expect(getTermsUrl("android", "https://outspan.so/conditions")).toBe("https://outspan.so/conditions");
    expect(getTermsUrl("ios", "https://outspan.so/conditions")).toBe("https://outspan.so/conditions");
  });
});
