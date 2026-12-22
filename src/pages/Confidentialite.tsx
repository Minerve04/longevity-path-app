import { Link } from "react-router-dom";
import { ArrowLeft, Smartphone, CloudOff, HardDrive, CreditCard, BarChart3, Building2 } from "lucide-react";
import { BottomNav } from "@/components/BottomNav";
import { useTranslation } from "react-i18next";
import { isNative } from "@/lib/native";
import { getStorePlatform } from "@/lib/purchases";

const POINTS = [
  { icon: Smartphone, key: "device" },
  { icon: CloudOff, key: "server" },
  { icon: HardDrive, key: "control" },
  { icon: CreditCard, key: "purchases" },
  { icon: BarChart3, key: "visits" },
  { icon: Building2, key: "publisher" },
] as const;

const Confidentialite = () => {
  const { t } = useTranslation();
  const native = isNative();
  // Sur Android, l'appli est exclue de la sauvegarde du téléphone (AndroidManifest.xml)
  const ios = getStorePlatform() === "ios";
  // La mesure des visites vient de l'hébergeur du site : elle n'existe pas dans l'appli installée
  const points = native ? POINTS.filter(({ key }) => key !== "visits") : POINTS;
  return (
  <div className="min-h-screen bg-background pb-24">
    <header className="sticky top-0 z-30 bg-background/95 backdrop-blur-xl border-b border-border px-4 pt-safe-4 pb-4">
      <div className="max-w-md mx-auto">
        <Link
          to="/settings"
          className="inline-flex items-center gap-1.5 min-h-11 text-sm font-medium text-primary hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t("nav.settings")}
        </Link>
        <h1 className="font-display text-[32px] leading-tight font-medium text-foreground">{t("settings.privacy")}</h1>
      </div>
    </header>

    <main className="max-w-md mx-auto px-4 py-6 space-y-4">
      {points.map(({ icon: Icon, key }) => (
        <section key={key} className="bg-card border border-border rounded-2xl p-5 flex gap-3">
          <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center flex-shrink-0">
            <Icon className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h2 className="text-[22px] leading-tight text-foreground">{t(`privacy.${key}.title`)}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{t(ios && key === "device" ? "privacy.device.nativeText" : `privacy.${key}.text`)}</p>
          </div>
        </section>
      ))}

      <p className="text-xs text-muted-foreground px-1">
        {t(native ? "privacy.nativeFooter" : "privacy.footer")} {t("settings.disclaimer")}
      </p>
    </main>

    <BottomNav />
  </div>
  );
};

export default Confidentialite;
