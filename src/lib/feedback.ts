import { Capacitor } from "@capacitor/core";
import { APP_VERSION } from "@/lib/version";

export const FEEDBACK_EMAIL = "contact@outspan.so";

const PLATFORM_NAMES: Record<string, string> = { android: "Android", ios: "iOS", web: "Web" };

/** "Android", "iOS" ou "Web" : aide à reproduire un souci, sans rien dire de la personne. */
export const feedbackPlatform = (): string => PLATFORM_NAMES[Capacitor.getPlatform()] ?? "Web";

/** Lien mailto prérempli. Seules la version et la plateforme y figurent, aucune donnée saisie. */
export const feedbackMailto = (subject: string, body: string): string =>
  `mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

export const feedbackContext = () => ({ version: APP_VERSION, platform: feedbackPlatform() });
