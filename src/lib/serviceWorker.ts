// Enregistrement du service worker de la version web (même comportement que
// l'enregistrement automatique de vite-plugin-pwa). Dans l'appli mobile, le code
// est embarqué : aucun service worker n'est enregistré.
import { Capacitor } from "@capacitor/core";

export const registerServiceWorker = (): void => {
  if (!import.meta.env.PROD) return;
  if (Capacitor.isNativePlatform()) return;
  if (!("serviceWorker" in navigator)) return;
  window.addEventListener("load", () => {
    void navigator.serviceWorker.register("/sw.js", { scope: "/" });
  });
};
