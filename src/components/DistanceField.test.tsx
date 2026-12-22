import { useState } from "react";
import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import i18n from "@/i18n";
import { DistanceField } from "@/components/DistanceField";
import { emptyDay, loadDayState, parseKm, readStoredDay, saveDayState } from "@/lib/day";

const Field = () => {
  const [km, setKm] = useState(0);
  return <DistanceField label="Footing" value={km} onChange={setKm} />;
};
const type = (text: string) => {
  fireEvent.click(screen.getByRole("button"));
  const input = screen.getByRole("textbox");
  fireEvent.change(input, { target: { value: text } });
  fireEvent.blur(input);
};

describe("distance facultative", () => {
  beforeEach(async () => {
    localStorage.clear();
    await i18n.changeLanguage("fr");
  });

  it("lit la virgule et le point, refuse le reste", () => {
    expect(parseKm("8,5")).toBe(8.5);
    expect(parseKm(" 21.0975 ")).toBe(21.1);
    expect(parseKm("")).toBe(0);
    ["abc", "-3", "1,2,3", ".", "1000"].forEach((text) => expect(parseKm(text)).toBeNull());
  });

  it("se saisit, se modifie et s'efface", () => {
    render(<Field />);
    expect(screen.getByText("Ajouter la distance")).toBeInTheDocument();
    type("8,5");
    expect(screen.getByText("8,5 km")).toBeInTheDocument();
    type("abc");
    expect(screen.getByText("8,5 km")).toBeInTheDocument();
    type("");
    expect(screen.getByText("Ajouter la distance")).toBeInTheDocument();
  });

  it("est enregistrée avec la journée et repart de zéro le lendemain", () => {
    saveDayState("2026-12-22", { ...emptyDay(), footing: true, footingKm: 8.5, bikeKm: 20 }, [], []);
    expect(readStoredDay("2026-12-22")).toMatchObject({ footingKm: 8.5, bikeKm: 20 });
    expect(loadDayState(new Date(2026, 11, 23, 8))).toMatchObject({ footingKm: 0, bikeKm: 0 });
  });

  it("relit les journées enregistrées avant cet ajout", () => {
    localStorage.setItem("longevity-2026-12-01", JSON.stringify({ footing: true }));
    expect(readStoredDay("2026-12-01")).toMatchObject({ footing: true, footingKm: 0, bikeKm: 0 });
  });
});
