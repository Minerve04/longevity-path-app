interface StreakBadgeProps {
  streak: number;
}

export const StreakBadge = ({ streak }: StreakBadgeProps) => {
  if (streak <= 0) {
    return (
      <span className="inline-flex items-center rounded-full bg-secondary px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
        Aucune série
      </span>
    );
  }

  return (
    <span className="inline-flex items-center rounded-full bg-gold-soft px-2.5 py-1 text-[11px] font-medium text-gold-text animate-scale-in">
      Série · {streak} jour{streak > 1 ? "s" : ""}
    </span>
  );
};
