import type { CapacitorConfig } from "@capacitor/cli";

// Pas de `server.url` : l'appli embarque son propre code, elle ne charge pas le site web.
const config: CapacitorConfig = {
  // Identifiant définitif une fois l'appli publiée sur les stores.
  appId: "so.outspan.ulysse",
  appName: "Ulysse",
  webDir: "dist",
  backgroundColor: "#FAFAFA",
  plugins: {
    SystemBars: { insetsHandling: "css", style: "LIGHT" },
    LocalNotifications: {
      smallIcon: "ic_stat_ulysse",
      iconColor: "#15281F",
      presentationOptions: ["banner", "list", "sound"],
    },
  },
};

export default config;
