import Premium from "@/pages/Premium";
import Stats from "@/pages/Stats";
import { usePremium } from "@/hooks/usePremium";
import { getStatsAccess } from "@/lib/premium";

/** Onglet Statistiques : les statistiques pour les abonnés, sinon l'offre d'abonnement. */
const StatsGate = () => {
  const { status, isPremium, offering } = usePremium();
  const hasPlans = (offering?.plans.length ?? 0) > 0;
  return getStatsAccess(status, isPremium, hasPlans) === "open" ? <Stats /> : <Premium inStatsTab />;
};

export default StatsGate;
