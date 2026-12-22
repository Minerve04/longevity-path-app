import { describe, expect, it } from "vitest";
import i18n from "@/i18n";
import { feedbackContext, feedbackMailto } from "@/lib/feedback";

describe("donner mon avis", () => {
  it("prépare un e-mail lisible vers l'adresse de contact", () => {
    const url = feedbackMailto("Mon avis sur Ulysse", "Bonjour,\n\nVersion 1.1.0 & Web");
    expect(url.startsWith("mailto:contact@outspan.so?subject=")).toBe(true);
    const params = new URLSearchParams(url.split("?")[1]);
    expect(params.get("subject")).toBe("Mon avis sur Ulysse");
    expect(params.get("body")).toBe("Bonjour,\n\nVersion 1.1.0 & Web");
  });

  it("mentionne seulement la version et la plateforme, dans chaque langue", async () => {
    for (const lng of ["fr", "en", "de", "es"]) {
      await i18n.changeLanguage(lng);
      const body = i18n.t("settings.feedbackBody", feedbackContext());
      expect(body).toContain("1.1.0");
      expect(body).toContain("Web");
      expect(i18n.t("settings.feedback")).not.toBe("settings.feedback");
    }
  });
});
