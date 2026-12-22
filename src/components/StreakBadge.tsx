import { useTranslation } from "react-i18next";

interface StreakBadgeProps {
  streak: number;
}

export const StreakBadge = ({ streak }: StreakBadgeProps) => {
  const { t } = useTranslation();

  if (streak <= 0) {
    return (
      <span className="inline-flex items-center rounded-full bg-secondary px-2.5 py-1 text-[11px] font-medium text-muted-foreground whitespace-nowrap">
        {t("dashboard.noStreak")}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center rounded-full bg-gold-soft px-2.5 py-1 text-[11px] font-medium text-gold-text whitespace-nowrap animate-scale-in">
      {t("dashboard.streak", { count: streak })}
    </span>
  );
};
