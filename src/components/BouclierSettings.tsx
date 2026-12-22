import { useState } from "react";
import { Shield } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  BouclierSettings as Settings,
  DEFAULT_PHRASE,
  loadBouclierSettings,
  saveBouclierSettings,
} from "@/lib/cravings";

export const BouclierSettings = () => {
  const [settings, setSettings] = useState<Settings>(loadBouclierSettings);

  const update = (patch: Partial<Settings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    saveBouclierSettings(next);
  };

  return (
    <section
      className="bg-card border border-border rounded-2xl shadow-soft p-4 space-y-4"
      aria-labelledby="bouclier-settings-title"
    >
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-supplement-soft flex items-center justify-center">
          <Shield className="h-5 w-5 text-supplement" />
        </div>
        <div>
          <h2 id="bouclier-settings-title" className="text-base font-extrabold text-foreground">
            Bouclier
          </h2>
          <p className="text-xs font-semibold text-muted-foreground">Tes mots, pour les moments d'envie</p>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="bouclier-phrase" className="text-xs font-bold">
          Ma phrase
        </Label>
        <Input
          id="bouclier-phrase"
          className="h-11"
          value={settings.phrase}
          maxLength={120}
          placeholder={DEFAULT_PHRASE}
          onChange={(e) => update({ phrase: e.target.value })}
        />
        <p className="text-[11px] text-muted-foreground">Affichée en grand quand tu ouvres le Bouclier.</p>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="bouclier-plan" className="text-xs font-bold">
          Mon plan
        </Label>
        <Textarea
          id="bouclier-plan"
          rows={3}
          value={settings.plan}
          maxLength={200}
          placeholder="Si j'ai envie de sucre après le déjeuner, alors je sors marcher"
          onChange={(e) => update({ plan: e.target.value })}
        />
        <p className="text-[11px] text-muted-foreground">
          Au format « Si… alors… ». Il te sera rappelé pendant les 10 minutes.
        </p>
      </div>
    </section>
  );
};
