import { useMemo } from "react";
import { Shield, Clock, Zap } from "lucide-react";
import { getCravingStats } from "@/lib/cravings";

export const BouclierStats = () => {
  const stats = useMemo(() => getCravingStats(), []);

  return (
    <section className="card-float p-4" aria-labelledby="bouclier-stats-title">
      <div className="flex items-center gap-2 mb-4">
        <Shield className="w-5 h-5 text-supplement" />
        <h3 id="bouclier-stats-title" className="font-extrabold text-foreground">
          Bouclier
        </h3>
      </div>

      <p className="text-xs font-bold text-muted-foreground mb-2">Envies surmontées</p>
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-supplement-soft p-3 text-center">
          <p className="text-2xl font-extrabold text-foreground">{stats.passedLast30}</p>
          <p className="text-xs font-semibold text-muted-foreground">30 derniers jours</p>
        </div>
        <div className="rounded-2xl bg-success-soft p-3 text-center">
          <p className="text-2xl font-extrabold text-foreground">{stats.passedTotal}</p>
          <p className="text-xs font-semibold text-muted-foreground">Depuis le début</p>
        </div>
      </div>

      {stats.topSlot && stats.topTrigger ? (
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex items-center justify-between gap-3">
            <dt className="flex items-center gap-2 text-muted-foreground font-semibold">
              <Clock className="h-4 w-4 text-supplement" />
              Créneau le plus fréquent
            </dt>
            <dd className="font-extrabold text-foreground">{stats.topSlot}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="flex items-center gap-2 text-muted-foreground font-semibold">
              <Zap className="h-4 w-4 text-supplement" />
              Déclencheur le plus fréquent
            </dt>
            <dd className="font-extrabold text-foreground">{stats.topTrigger}</dd>
          </div>
        </dl>
      ) : (
        <p className="mt-4 text-xs font-semibold text-muted-foreground">
          Encore quelques utilisations pour découvrir tes heures à risque.
        </p>
      )}
    </section>
  );
};
