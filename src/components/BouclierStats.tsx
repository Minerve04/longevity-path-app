import { useMemo } from "react";
import { Shield, Clock, Zap } from "lucide-react";
import { getCravingStats } from "@/lib/cravings";

export const BouclierStats = () => {
  const stats = useMemo(() => getCravingStats(), []);

  return (
    <section className="card-float p-5" aria-labelledby="bouclier-stats-title">
      <div className="flex items-center gap-2 mb-4">
        <span className="h-9 w-9 rounded-full bg-secondary flex items-center justify-center">
          <Shield className="h-4 w-4 text-primary" strokeWidth={1.8} />
        </span>
        <h3 id="bouclier-stats-title" className="text-[22px] leading-tight text-foreground">
          Bouclier
        </h3>
      </div>

      <p className="text-xs font-medium text-muted-foreground mb-2">Envies surmontées</p>
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-secondary p-3 text-center">
          <p className="font-display text-3xl leading-none font-medium text-foreground">{stats.passedLast30}</p>
          <p className="mt-1 text-xs text-muted-foreground">30 derniers jours</p>
        </div>
        <div className="rounded-2xl bg-secondary p-3 text-center">
          <p className="font-display text-3xl leading-none font-medium text-foreground">{stats.passedTotal}</p>
          <p className="mt-1 text-xs text-muted-foreground">Depuis le début</p>
        </div>
      </div>

      {stats.topSlot && stats.topTrigger ? (
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex items-center justify-between gap-3">
            <dt className="flex items-center gap-2 text-muted-foreground">
              <Clock className="h-4 w-4 text-primary" />
              Créneau le plus fréquent
            </dt>
            <dd className="font-normal text-foreground">{stats.topSlot}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="flex items-center gap-2 text-muted-foreground">
              <Zap className="h-4 w-4 text-primary" />
              Déclencheur le plus fréquent
            </dt>
            <dd className="font-normal text-foreground">{stats.topTrigger}</dd>
          </div>
        </dl>
      ) : (
        <p className="mt-4 text-xs text-muted-foreground">
          Encore quelques utilisations pour découvrir tes heures à risque.
        </p>
      )}
    </section>
  );
};
