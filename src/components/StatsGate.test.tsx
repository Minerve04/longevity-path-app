import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import i18n from "@/i18n";
import StatsGate from "@/components/StatsGate";
import { getStatsAccess } from "@/lib/premium";

const premium = vi.hoisted(() => ({ value: {} as Record<string, unknown> }));
vi.mock("@/hooks/usePremium", async (original) => {
  const actual = await original<typeof import("@/hooks/usePremium")>();
  return { ...actual, usePremium: () => ({ ...actual.PREMIUM_UNAVAILABLE, ...premium.value }) };
});
vi.mock("@/pages/Stats", () => ({ default: () => <p>contenu des statistiques</p> }));

const week = { unit: "day", count: 7 };
const offering = {
  id: "default",
  plans: [
    { id: "an", packageType: "ANNUAL", title: "Annuel", priceString: "29,99 €", period: { unit: "year", count: 1 }, trial: week },
    { id: "mois", packageType: "MONTHLY", title: "Mensuel", priceString: "3,99 €", period: { unit: "month", count: 1 }, trial: week },
  ],
};
const show = async (value: Record<string, unknown>) => {
  await i18n.changeLanguage("fr");
  premium.value = value;
  render(<MemoryRouter><StatsGate /></MemoryRouter>);
};

describe("onglet Statistiques", () => {
  it("reste ouvert sur le web, pour les abonnés et s'il n'y a rien à vendre", () => {
    expect(getStatsAccess("unavailable", false, false)).toBe("open");
    expect(getStatsAccess("ready", true, true)).toBe("open");
    expect(getStatsAccess("error", true, false)).toBe("open");
    expect(getStatsAccess("ready", false, false)).toBe("open");
    expect(getStatsAccess("ready", false, true)).toBe("locked");
    expect(getStatsAccess("error", false, false)).toBe("locked");
    expect(getStatsAccess("loading", false, false)).toBe("loading");
  });

  it("montre les statistiques à un abonné", async () => {
    await show({ status: "ready", isPremium: true, offering });
    expect(screen.getByText("contenu des statistiques")).toBeInTheDocument();
  });

  it("montre l'offre, l'essai et le prix après l'essai à un non-abonné", async () => {
    await show({ status: "ready", isPremium: false, offering, platform: "android" });
    expect(screen.queryByText("contenu des statistiques")).toBeNull();
    expect(screen.getAllByRole("radio")).toHaveLength(2);
    expect(screen.getByText(/7 jours d'essai gratuit, puis 29,99 € par an/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Conditions d'utilisation" })).toHaveAttribute("href", "https://outspan.so/terms");
  });
});
