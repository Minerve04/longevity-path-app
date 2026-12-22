import { Trophy, Flame, CheckCircle2 } from "lucide-react";
import { getBestStreak, getCurrentStreak, getTotalValidatedDays, STREAK_THRESHOLD } from "@/lib/history";
import { BadgesRow } from "@/components/BadgesRow";
import { useTranslation } from "react-i18next";

export const PersonalRecords = () => {
  const { t } = useTranslation();
  const currentStreak = getCurrentStreak();
  const bestStreak = getBestStreak();
  const totalValidated = getTotalValidatedDays();

  return (
    <div className="card-float p-5 space-y-4">
      <div className="flex items-center gap-2">
        <span className="h-9 w-9 rounded-full bg-secondary flex items-center justify-center">
          <Trophy className="h-4 w-4 text-primary" strokeWidth={1.8} />
        </span>
        <h3 className="text-[22px] leading-tight text-foreground">{t("stats.records.title")}</h3>
      </div>

      <p className="text-xs text-muted-foreground">
        {t("stats.records.rule", { threshold: STREAK_THRESHOLD })}
      </p>

      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-2xl bg-secondary p-3 text-center">
          <Flame className="h-4 w-4 text-primary mx-auto mb-1.5" strokeWidth={1.8} />
          <p className="font-display text-3xl leading-none font-medium text-foreground">{currentStreak}</p>
          <p className="mt-1 text-[10px] text-muted-foreground">{t("stats.records.current")}</p>
        </div>
        <div className="rounded-2xl bg-secondary p-3 text-center">
          <Trophy className="h-4 w-4 text-primary mx-auto mb-1.5" strokeWidth={1.8} />
          <p className="font-display text-3xl leading-none font-medium text-foreground">{bestStreak}</p>
          <p className="mt-1 text-[10px] text-muted-foreground">{t("stats.records.best")}</p>
        </div>
        <div className="rounded-2xl bg-secondary p-3 text-center">
          <CheckCircle2 className="h-4 w-4 text-primary mx-auto mb-1.5" strokeWidth={1.8} />
          <p className="font-display text-3xl leading-none font-medium text-foreground">{totalValidated}</p>
          <p className="mt-1 text-[10px] text-muted-foreground">{t("stats.records.validated")}</p>
        </div>
      </div>


      <BadgesRow streak={Math.max(currentStreak, bestStreak)} />
    </div>
  );
};
