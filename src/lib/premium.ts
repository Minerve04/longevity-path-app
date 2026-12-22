// Réglages de l'écran Premium. Rien n'est payant tant que PREMIUM_FEATURES est vide.
import type { StorePlatform } from "@/lib/purchases";

export interface PremiumFeature {
  id: string;
  /** Clé de traduction du texte de l'avantage (à créer dans les 4 langues). */
  textKey: string;
}

/**
 * Avantages de l'abonnement. VIDE pour l'instant : le contenu premium n'est pas
 * décidé. Tant que la liste est vide, le lien « Ulysse Premium » reste masqué.
 */
export const PREMIUM_FEATURES: PremiumFeature[] = [];

/** Conditions d'utilisation propres à Ulysse. Vide = conditions standard d'Apple sur iOS, pas de lien sur Android. */
export const TERMS_URL = "";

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
