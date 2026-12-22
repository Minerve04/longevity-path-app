import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";

const SPLASH_KEY = "ulysse-splash-shown";

// Affiché une seule fois par session, 800 ms au maximum.
const shouldShowSplash = (): boolean => {
  try {
    if (sessionStorage.getItem(SPLASH_KEY)) return false;
    sessionStorage.setItem(SPLASH_KEY, "1");
    return true;
  } catch {
    return false;
  }
};

const SplashScreen = () => {
  const { t } = useTranslation();
  const [isVisible, setIsVisible] = useState(shouldShowSplash);
  const [isFading, setIsFading] = useState(false);

  useEffect(() => {
    if (!isVisible) return;
    const fadeTimer = setTimeout(() => setIsFading(true), 500);
    const hideTimer = setTimeout(() => setIsVisible(false), 800);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, [isVisible]);

  if (!isVisible) return null;

  return (
    <div
      className={`fixed inset-0 z-[100] bg-background flex flex-col items-center justify-center transition-opacity duration-300 ${
        isFading ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      <div className="flex flex-col items-center gap-4 animate-scale-in motion-reduce:animate-none">
        <img src="/ulysse-helmet.png" alt={t("app.logoAlt")} className="w-20 h-20" />
        <h1 className="font-display text-5xl font-medium text-foreground">Ulysse</h1>
        <p className="px-6 text-center text-sm text-muted-foreground">
          {t("app.tagline")}
        </p>
      </div>
    </div>
  );
};

export default SplashScreen;
