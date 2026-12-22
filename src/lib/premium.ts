// Réglages de l'abonnement. Rien n'est payant sur le web ni sans clé RevenueCat.
import type { StorePlatform } from "@/lib/purchases";

export interface PremiumFeature {
  id: string;
  /** Clé de traduction du texte de l'avantage (à créer dans les 4 langues). */
  textKey: string;
}

/**
 * L'abonnement ouvre l'onglet Statistiques ; Aujourd'hui et Paramètres restent gratuits.
 * Prix et essai (3,99 €/mois ou 29,99 €/an, 7 jours gratuits) se règlent dans les
 * stores : ils ne sont jamais écrits dans l'appli.
 */
export const PREMIUM_FEATURES: PremiumFeature[] = [
  { id: "records", textKey: "premium.features.records" },
  { id: "calendar", textKey: "premium.features.calendar" },
  { id: "details", textKey: "premium.features.details" },
  { id: "shield", textKey: "premium.features.shield" },
];

/** Conditions d'utilisation d'Ulysse. Vide = conditions standard d'Apple sur iOS, pas de lien sur Android. */
export const TERMS_URL = "https://outspan.so/terms";

export const APPLE_STANDARD_TERMS_URL =
  "https://www.apple.com/legal/internet-services/itunes/dev/stdeula/";

/** Lien vers les conditions à afficher, ou null s'il n'y en a pas. */
export const getTermsUrl = (
  platform: StorePlatform | null,
  termsUrl: string = TERMS_URL
): string | null => {
  const custom = termsUrl.trim();
  if (custom) return custom;
  return platform === "ios" ? APPLE_STANDARD_TERMS_URL : null;
};

/** Le lien « Ulysse Premium » n'apparaît que si les achats sont prêts ET qu'il y a des avantages à présenter. */
export const shouldShowPremiumLink = (
  status: string,
  features: PremiumFeature[] = PREMIUM_FEATURES
): boolean => status === "ready" && features.length > 0;

export type StatsAccess = "open" | "loading" | "locked";

/**
 * Onglet Statistiques : libre sur le web et tant que les achats ne sont pas
 * configurés (sinon personne ne pourrait s'abonner), réservé aux abonnés ailleurs.
 */
export const getStatsAccess = (
  status: string,
  isPremium: boolean,
  hasPlans: boolean
): StatsAccess => {
  if (status === "unavailable" || isPremium) return "open";
  // Aucune formule à vendre : on ne bloque pas un onglet que personne ne pourrait ouvrir
  if (status === "ready" && !hasPlans) return "open";
  return status === "loading" ? "loading" : "locked";
};
