import { useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";
import { getMonthDays, HistoryEntry, toDateKey } from "@/lib/history";

const WEEKDAYS = ["L", "M", "M", "J", "V", "S", "D"];

const levelClass = (entry: HistoryEntry) => {
  if (entry.progress >= 100) return "bg-success text-white";
  if (entry.progress >= 75) return "bg-success/70 text-white";
  if (entry.progress >= 50) return "bg-accent/70 text-white";
  if (entry.progress >= 25) return "bg-accent/40 text-foreground";
  if (entry.progress > 0) return "bg-sport-soft text-sport";
  return "bg-secondary/60 text-muted-foreground/60";
};

export const MonthHeatmap = () => {
  const today = new Date();
  const currentYear = today.getFullYear();
  const currentMonth = today.getMonth();

  const [year, setYear] = useState(currentYear);
  const [month, setMonth] = useState(currentMonth);

  const days = getMonthDays(year, month);
  const todayKey = toDateKey(today);
  const isCurrentMonth = year === currentYear && month === currentMonth;

  // Décalage pour aligner sur lundi
  const firstDay = new Date(year, month, 1).getDay();
  const offset = (firstDay + 6) % 7;

  const monthLabel = new Date(year, month, 1).toLocaleDateString("fr-FR", {
    month: "long",
    year: "numeric",
  });

  const goToPreviousMonth = () => {
    if (month === 0) {
      setMonth(11);
      setYear((y) => y - 1);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const goToNextMonth = () => {
    if (isCurrentMonth) return;
    if (month === 11) {
      setMonth(0);
      setYear((y) => y + 1);
    } else {
      setMonth((m) => m + 1);
    }
  };

  const goToPreviousYear = () => {
    setYear((y) => y - 1);
  };

  const goToNextYear = () => {
    if (year >= currentYear && month >= currentMonth) return;
    setYear((y) => y + 1);
    if (year + 1 > currentYear) {
      setMonth(currentMonth);
    }
  };

  const hasData = days.some((entry) => entry.progress > 0 || entry.validated);

  const navButtonClass =
    "h-7 w-7 rounded-lg flex items-center justify-center transition-colors bg-secondary/50 text-muted-foreground hover:bg-secondary hover:text-foreground disabled:opacity-0 disabled:pointer-events-none";

  return (
    <div className="card-float p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="h-8 w-8 rounded-xl bg-success-soft flex items-center justify-center">
            <CalendarDays className="h-4 w-4 text-success" />
          </span>
          <h3 className="text-base font-extrabold text-foreground capitalize">{monthLabel}</h3>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={goToPreviousYear}
            aria-label="Année précédente"
            className={navButtonClass}
          >
            <ChevronsLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={goToPreviousMonth}
            aria-label="Mois précédent"
            className={navButtonClass}
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <h3 className="text-base font-extrabold text-foreground capitalize min-w-[8rem] text-center">
            {monthLabel}
          </h3>
          <button
            type="button"
            onClick={goToNextMonth}
            disabled={isCurrentMonth}
            aria-label="Mois suivant"
            className={navButtonClass}
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={goToNextYear}
            disabled={year >= currentYear && month >= currentMonth}
            aria-label="Année suivante"
            className={navButtonClass}
          >
            <ChevronsRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1.5 mb-1.5">
        {WEEKDAYS.map((d, i) => (
          <div key={i} className="text-center text-[10px] font-bold text-muted-foreground">
            {d}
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
              className={`aspect-square rounded-lg flex items-center justify-center text-[11px] font-bold transition-all ${levelClass(
                entry
              )} ${isToday ? "ring-2 ring-primary ring-offset-1 ring-offset-card" : ""} ${
                entry.validated ? "border border-success" : ""
              }`}
            >
              {dayNumber}
            </div>
          );
        })}
      </div>

      <div className="mt-3 flex items-center justify-end gap-1.5 text-[10px] font-semibold text-muted-foreground">
        <span>0%</span>
        <span className="h-3 w-3 rounded bg-secondary/60" />
        <span className="h-3 w-3 rounded bg-sport-soft" />
        <span className="h-3 w-3 rounded bg-accent/70" />
        <span className="h-3 w-3 rounded bg-success/70" />
        <span className="h-3 w-3 rounded bg-success" />
        <span>100%</span>
      </div>

      {!hasData && (
        <p className="mt-3 text-center text-xs text-muted-foreground/80">Aucune donnée ce mois-ci</p>
      )}
    </div>
  );
};
