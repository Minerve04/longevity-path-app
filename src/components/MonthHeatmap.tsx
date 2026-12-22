import { CalendarDays } from "lucide-react";
import { getMonthDays, HistoryEntry, toDateKey } from "@/lib/history";
import { formatDate, weekdayInitial } from "@/lib/locale";
import { useTranslation } from "react-i18next";

// Semaine du lundi au dimanche (0 = dimanche)
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

const levelClass = (entry: HistoryEntry) => {
  if (entry.progress >= 100) return "bg-primary text-primary-foreground";
  if (entry.progress >= 75) return "bg-gold text-foreground";
  if (entry.progress >= 50) return "bg-gold/60 text-foreground";
  if (entry.progress >= 25) return "bg-gold/30 text-foreground";
  if (entry.progress > 0) return "bg-gold-soft text-foreground";
  return "bg-secondary/60 text-muted-foreground";
};

interface MonthHeatmapProps {
  year: number;
  month: number;
}

export const MonthHeatmap = ({ year, month }: MonthHeatmapProps) => {
  const { t } = useTranslation();
  const today = new Date();
  const currentYear = today.getFullYear();
  const currentMonth = today.getMonth();

  const days = getMonthDays(year, month);
  const todayKey = toDateKey(today);
  const isCurrentMonth = year === currentYear && month === currentMonth;

  // Décalage pour aligner sur lundi
  const firstDay = new Date(year, month, 1).getDay();
  const offset = (firstDay + 6) % 7;

  const monthLabel = formatDate(new Date(year, month, 1), { month: "long", year: "numeric" });

  const hasData = days.some((entry) => entry.progress > 0 || entry.validated);

  return (
    <div className="card-float p-5">
      <div className="flex items-center gap-2 mb-3">
        <span className="h-9 w-9 rounded-full bg-secondary flex items-center justify-center">
          <CalendarDays className="h-4 w-4 text-primary" strokeWidth={1.8} />
        </span>
        <h3 className="text-[22px] leading-tight text-foreground">{monthLabel}</h3>
      </div>


      <div className="grid grid-cols-7 gap-1.5 mb-1.5">
        {WEEK_ORDER.map((day) => (
          <div key={day} className="text-center text-[10px] font-medium text-muted-foreground">
            {weekdayInitial(day)}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1.5">
        {Array.from({ length: offset }).map((_, i) => (
          <div key={`empty-${i}`} />
        ))}
        {days.map((entry) => {
          const dayNumber = parseInt(entry.date.split("-")[2], 10);
          const isToday = isCurrentMonth && entry.date === todayKey;
          return (
            <div
              key={entry.date}
              title={`${entry.date} — ${entry.progress}%${entry.validated ? " ✓" : ""}`}
              className={`aspect-square rounded-full flex items-center justify-center text-[11px] font-medium transition-all ${levelClass(
                entry
              )} ${isToday ? "ring-2 ring-primary ring-offset-1 ring-offset-card" : ""} ${
                entry.validated ? "border border-primary" : ""
              }`}
            >
              {dayNumber}
            </div>
          );
        })}
      </div>

      <div className="mt-3 flex items-center justify-end gap-1.5 text-[10px] text-muted-foreground">
        <span>0%</span>
        <span className="h-3 w-3 rounded-full bg-secondary/60" />
        <span className="h-3 w-3 rounded-full bg-gold-soft" />
        <span className="h-3 w-3 rounded-full bg-gold/30" />
        <span className="h-3 w-3 rounded-full bg-gold/60" />
        <span className="h-3 w-3 rounded-full bg-gold" />
        <span className="h-3 w-3 rounded-full bg-primary" />
        <span>100%</span>
      </div>

      {!hasData && (
        <p className="mt-3 text-center text-xs text-muted-foreground">{t("stats.heatmapNoData")}</p>
      )}
    </div>
  );
};
