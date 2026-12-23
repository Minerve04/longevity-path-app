import { useState } from "react";
import Premium from "@/pages/Premium";
import Stats from "@/pages/Stats";
import { usePremium } from "@/hooks/usePremium";
import { getStatsAccess } from "@/lib/premium";
import { hasReviewAccess } from "@/lib/reviewAccess";

/** Onglet Statistiques : les statistiques pour les abonnés, sinon l'offre d'abonnement. */
const StatsGate = () => {
  const { status, isPremium, offering } = usePremium();
  const [review, setReview] = useState(hasReviewAccess);
  const hasPlans = (offering?.plans.length ?? 0) > 0;
  return review || getStatsAccess(status, isPremium, hasPlans) === "open" ? (
    <Stats />
  ) : (
    <Premium inStatsTab onReviewAccess={() => setReview(true)} />
  );
};

export default StatsGate;
