import { TrendingUp } from "lucide-react";
import { getLastDays } from "@/lib/history";
import { barClass } from "@/lib/scale";
import { weekdayInitial } from "@/lib/locale";
import { useTranslation } from "react-i18next";

export const WeeklyTrend = () => {
  const { t } = useTranslation();
  const days = getLastDays(7);
  const average = Math.round(days.reduce((acc, d) => acc + d.progress, 0) / (days.length || 1));

  return (
    <div className="card-float p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="h-9 w-9 rounded-full bg-secondary flex items-center justify-center">
            <TrendingUp className="h-4 w-4 text-primary" strokeWidth={1.8} />
          </span>
          <h3 className="text-[22px] leading-tight text-foreground">{t("stats.weekTitle")}</h3>
        </div>
        <span className="shrink-0 text-xs font-medium text-success-5">
          {t("stats.weekAvg", { value: average })}
        </span>
      </div>

      <div className="flex items-end justify-between gap-2 h-32">
        {days.map((day) => {
          const date = new Date(`${day.date}T00:00:00`);
          return (
            <div key={day.date} className="flex-1 flex flex-col items-center gap-1.5">
              <span className="text-[10px] text-muted-foreground">{day.progress}%</span>
              <div className="w-full h-20 flex items-end">
                <div className="w-full h-full rounded-full bg-secondary overflow-hidden flex items-end">
                  <div
                    className={`w-full rounded-full transition-all duration-700 ease-out ${barClass(day.progress)}`}
                    style={{ height: `${Math.max(day.progress, 4)}%` }}
                  />
                </div>
              </div>
              <span className="text-[10px] font-medium text-muted-foreground">
                {weekdayInitial(date.getDay())}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
