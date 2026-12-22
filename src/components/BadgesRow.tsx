import { getBadges } from "@/lib/history";

interface BadgesRowProps {
  streak: number;
}

export const BadgesRow = ({ streak }: BadgesRowProps) => {
  const badges = getBadges(streak);

  return (
    <div className="flex gap-2">
      {badges.map((badge) => (
        <div
          key={badge.id}
          className={`flex-1 rounded-2xl border p-3 text-center transition-all duration-300 ${
            badge.unlocked ? "bg-gold-soft border-transparent" : "bg-card border-border opacity-60"
          }`}
        >
          <div className="text-xl leading-none">{badge.emoji}</div>
          <p
            className={`mt-1 text-[11px] font-medium ${
              badge.unlocked ? "text-gold-text" : "text-muted-foreground"
            }`}
          >
            {badge.label}
          </p>
        </div>
      ))}
    </div>
  );
};
