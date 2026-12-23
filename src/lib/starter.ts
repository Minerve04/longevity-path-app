// Réglages de départ. Les personnes qui avaient déjà des données gardent les éléments
// d'origine (« v1 »). Une première ouverture reçoit un départ neutre (« v2 ») :
// sport inchangé, nutrition faite d'habitudes, aucun complément affiché.
import { listAppKeys } from "@/lib/storage";
import { catalogLabel, CATALOG } from "@/lib/catalog";
import { DEFAULT_REMINDERS, REMINDERS_KEY, ensureDefaultReminders } from "@/lib/reminders";

export const STARTER_KEY = "hero-starter";
const HIDDEN_KEY = "hero-hidden-elements";
const CUSTOM_SUPPLEMENTS_KEY = "hero-custom-supplements";
const GOALS_KEY = "hero-goals";

/** Objectifs de départ des nouveaux venus : atteignables dès le premier jour. */
export const STARTER_GOALS = { pushups: 30, abs: 30, squats: 30, bikeDuration: 20 };

/** Éléments de nutrition proposés d'emblée aux nouveaux venus. */
export const STARTER_NUTRITION = ["water", "fruitsVeg", "noAddedSugar"];
/** Compléments d'origine, masqués (et non supprimés) pour les nouveaux venus. */
export const STARTER_HIDDEN = ["codLiverOil", "pumpkinOil", "garlicCapsule"];

export const ensureStarterSetup = (now: number = Date.now()): void => {
  try {
    if (localStorage.getItem(STARTER_KEY) === null) {
      if (listAppKeys().length > 0) {
        localStorage.setItem(STARTER_KEY, "v1");
      } else {
        localStorage.setItem(HIDDEN_KEY, JSON.stringify(STARTER_HIDDEN));
        const nutrition = STARTER_NUTRITION.map((key, index) => {
          const item = CATALOG.find((entry) => entry.key === key)!;
          return { id: `${now + index}`, label: catalogLabel(key), ...(item.goal ? { goal: item.goal } : {}) };
        });
        localStorage.setItem(CUSTOM_SUPPLEMENTS_KEY, JSON.stringify(nutrition));
        localStorage.setItem(GOALS_KEY, JSON.stringify(STARTER_GOALS));
        // Pas de rappel « Suppléments du matin » sans compléments
        localStorage.setItem(REMINDERS_KEY, JSON.stringify(DEFAULT_REMINDERS.filter((r) => r.id !== "1")));
        localStorage.setItem(STARTER_KEY, "v2");
      }
    }
  } catch {
    // stockage indisponible : l'appli garde ses valeurs par défaut en mémoire
  }
  ensureDefaultReminders();
};
