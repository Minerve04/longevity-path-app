import type { CapacitorConfig } from "@capacitor/cli";

// Appli mobile (App Store / Google Play). Pas de `server.url` : l'appli embarque
// son propre code (le contenu de `dist`), elle ne charge pas le site web.
const config: CapacitorConfig = {
  appId: "so.outspan.ulysse",
  appName: "Ulysse",
  webDir: "dist",
  plugins: {
    // Rappels : petite icône blanche (res/drawable/ic_stat_ulysse) teintée en vert forêt
    LocalNotifications: {
      smallIcon: "ic_stat_ulysse",
      iconColor: "#15281F",
    },
  },
};

export default config;
