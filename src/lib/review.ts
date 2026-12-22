// Demande d'avis sur le store, une seule fois, après une série de 7 jours.
// Apple et Google décident d'afficher ou non la fenêtre : on ne le saura pas,
// et on ne propose jamais rien en échange d'un avis.
import { InAppReview } from "@capacitor-community/in-app-review";
import { isNative } from "@/lib/native";

export const REVIEW_KEY = "hero-review-asked";
export const REVIEW_STREAK = 7;

export const shouldAskForReview = (streak: number, native: boolean = isNative()): boolean =>
  native && streak >= REVIEW_STREAK && localStorage.getItem(REVIEW_KEY) === null;

export const maybeAskForReview = async (streak: number): Promise<void> => {
  if (!shouldAskForReview(streak)) return;
  localStorage.setItem(REVIEW_KEY, new Date().toISOString().slice(0, 10));
  try {
    await InAppReview.requestReview();
  } catch {
    // Pas de store sur l'appareil, ou version installée hors store : rien à faire
  }
};
