// Bouton retour d'Android : ferme d'abord une fenêtre ouverte, sinon revient à
// l'écran précédent, et quitte l'appli depuis Aujourd'hui. Natif seulement.
import { Capacitor } from "@capacitor/core";

const OPEN_OVERLAY =
  '[role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"], [role="menu"][data-state="open"], [role="listbox"][data-state="open"]';

/** Ferme la fenêtre ouverte (les fenêtres de l'appli se ferment avec Échap). */
export const closeOpenOverlay = (): boolean => {
  if (!document.querySelector(OPEN_OVERLAY)) return false;
  document.dispatchEvent(
    new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true, cancelable: true })
  );
  return true;
};

export type BackAction = "closed-overlay" | "exit" | "back" | "home";

export const handleBackButton = (opts: {
  pathname: string;
  canGoBack: boolean;
  goBack: () => void;
  goHome: () => void;
  exit: () => void;
}): BackAction => {
  if (closeOpenOverlay()) return "closed-overlay";
  if (opts.pathname === "/") {
    opts.exit();
    return "exit";
  }
  if (opts.canGoBack) {
    opts.goBack();
    return "back";
  }
  opts.goHome();
  return "home";
};

export const startNativeBackButton = (goHome: () => void): (() => void) => {
  if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== "android") return () => {};
  let stopped = false;
  let remove: (() => void) | null = null;

  void (async () => {
    try {
      const { App } = await import("@capacitor/app");
      const handle = await App.addListener("backButton", ({ canGoBack }) => {
        handleBackButton({
          pathname: window.location.pathname,
          canGoBack,
          goBack: () => window.history.back(),
          goHome,
          exit: () => void App.exitApp(),
        });
      });
      if (stopped) void handle.remove();
      else remove = () => void handle.remove();
    } catch {
      // comportement par défaut du système
    }
  })();

  return () => {
    stopped = true;
    remove?.();
  };
};
