import type { CapacitorConfig } from "@capacitor/cli";

// Appli mobile (App Store / Google Play). Pas de `server.url` : l'appli embarque
// son propre code (le contenu de `dist`), elle ne charge pas le site web.
const config: CapacitorConfig = {
  appId: "so.outspan.ulysse",
  appName: "Ulysse",
  webDir: "dist",
};

export default config;
