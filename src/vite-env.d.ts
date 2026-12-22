/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Clé publique RevenueCat de l'appli iOS (commence par « appl_ »). Jamais de clé secrète « sk_ ». */
  readonly VITE_REVENUECAT_IOS_KEY?: string;
  /** Clé publique RevenueCat de l'appli Android (commence par « goog_ »). Jamais de clé secrète « sk_ ». */
  readonly VITE_REVENUECAT_ANDROID_KEY?: string;
}
