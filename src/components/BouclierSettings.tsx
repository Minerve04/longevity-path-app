import { useState } from "react";
import { Shield } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useTranslation } from "react-i18next";
import {
  BouclierSettings as Settings,
  getDefaultPhrase,
  loadBouclierSettings,
  saveBouclierSettings,
} from "@/lib/cravings";

export const BouclierSettings = () => {
  const { t } = useTranslation();
  const [settings, setSettings] = useState<Settings>(loadBouclierSettings);

  const update = (patch: Partial<Settings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    saveBouclierSettings(next);
  };

  return (
    <section
      className="bg-card border border-border rounded-2xl p-5 space-y-4"
      aria-labelledby="bouclier-settings-title"
    >
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center">
          <Shield className="h-5 w-5 text-primary" />
        </div>
        <div>
          <h2 id="bouclier-settings-title" className="text-[22px] leading-tight text-foreground">
            {t("bouclier.name")}
          </h2>
          <p className="text-xs text-muted-foreground">{t("bouclier.settings.subtitle")}</p>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="bouclier-phrase" className="text-xs font-medium">
          {t("bouclier.settings.phrase")}
        </Label>
        <Input
          id="bouclier-phrase"
          className="h-11"
          value={settings.phrase}
          maxLength={120}
          placeholder={getDefaultPhrase()}
          onChange={(e) => update({ phrase: e.target.value })}
        />
        <p className="text-[11px] text-muted-foreground">{t("bouclier.settings.phraseHelp")}</p>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="bouclier-plan" className="text-xs font-medium">
          {t("bouclier.myPlan")}
        </Label>
        <Textarea
          id="bouclier-plan"
          rows={3}
          value={settings.plan}
          maxLength={200}
          placeholder={t("bouclier.settings.planPlaceholder")}
          onChange={(e) => update({ plan: e.target.value })}
        />
        <p className="text-[11px] text-muted-foreground">
          {t("bouclier.settings.planHelp")}
        </p>
      </div>
    </section>
  );
};
