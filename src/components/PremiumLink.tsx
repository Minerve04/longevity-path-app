import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { usePremium } from "@/hooks/usePremium";
import { shouldShowPremiumLink } from "@/lib/premium";

/** Lien « Ulysse Premium » des Paramètres : masqué tant qu'il n'y a rien à proposer. */
export const PremiumLink = () => {
  const { t } = useTranslation();
  const { status } = usePremium();
  if (!shouldShowPremiumLink(status)) return null;

  return (
    <Link
      to="/premium"
      className="flex items-center justify-between min-h-11 -mx-1 px-1 rounded-lg text-sm font-medium text-primary hover:underline"
    >
      {t("premium.title")}
      <ChevronRight className="h-4 w-4" aria-hidden="true" />
    </Link>
  );
};
