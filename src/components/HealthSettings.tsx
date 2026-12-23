import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { HeartPulse } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  connectHealth,
  disconnectHealth,
  healthAvailability,
  isHealthEnabled,
  isHealthSupported,
  openHealthSettings,
  type HealthAvailability,
} from "@/lib/health";

/** Réglage Health Connect : affiché seulement dans l'application Android. */
export const HealthSettings = () => {
  const { t } = useTranslation();
  const [enabled, setEnabled] = useState(isHealthEnabled);
  const [availability, setAvailability] = useState<HealthAvailability | null>(null);
  const [denied, setDenied] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!isHealthSupported()) return;
    let active = true;
    healthAvailability().then((value) => {
      if (active) setAvailability(value);
    });
    return () => {
      active = false;
    };
  }, []);

  if (!isHealthSupported()) return null;

  const connect = async () => {
    setBusy(true);
    const ok = await connectHealth();
    setBusy(false);
    setEnabled(ok);
    setDenied(!ok);
  };

  const stop = () => {
    disconnectHealth();
    setEnabled(false);
    setDenied(false);
  };

  return (
    <section
      className="bg-card border border-border rounded-2xl p-5 space-y-3"
      aria-labelledby="health-settings-title"
    >
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center flex-shrink-0">
          <HeartPulse className="h-5 w-5 text-primary" />
        </div>
        <div className="min-w-0">
          <h2 id="health-settings-title" className="text-[22px] leading-tight text-foreground">
            {t("health.title")}
          </h2>
          <p className="text-xs text-muted-foreground">{t("health.subtitle")}</p>
        </div>
      </div>

      <p className="text-xs text-muted-foreground">{t("health.desc")}</p>

      {availability === "missing" ? (
        <>
          <p className="text-sm text-foreground">{t("health.missing")}</p>
          <Button variant="outline" className="w-full min-h-11" onClick={openHealthSettings}>
            {t("health.install")}
          </Button>
        </>
      ) : enabled ? (
        <>
          <p className="text-sm text-foreground">{t("health.connected")}</p>
          <div className="flex flex-col gap-2">
            <Button variant="outline" className="w-full min-h-11" onClick={openHealthSettings}>
              {t("health.manage")}
            </Button>
            <Button variant="ghost" className="w-full min-h-11" onClick={stop}>
              {t("health.disconnect")}
            </Button>
          </div>
        </>
      ) : (
        <>
          {denied && <p className="text-sm text-foreground">{t("health.denied")}</p>}
          <Button
            className="w-full min-h-11"
            disabled={busy || availability === null}
            onClick={connect}
          >
            {t("health.connect")}
          </Button>
          {denied && (
            <Button variant="outline" className="w-full min-h-11" onClick={openHealthSettings}>
              {t("health.manage")}
            </Button>
          )}
        </>
      )}
    </section>
  );
};
