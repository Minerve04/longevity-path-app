import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";
import { formatDate } from "@/lib/locale";
import { useTranslation } from "react-i18next";

interface MonthNavigatorProps {
  year: number;
  month: number;
  onChange: (year: number, month: number) => void;
}

const navButtonClass =
  "h-9 w-9 rounded-full flex items-center justify-center transition-colors bg-secondary text-primary hover:bg-border disabled:opacity-30 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

export const MonthNavigator = ({ year, month, onChange }: MonthNavigatorProps) => {
  const { t } = useTranslation();
  const today = new Date();
  const currentYear = today.getFullYear();
  const currentMonth = today.getMonth();
  const isCurrentMonth = year === currentYear && month === currentMonth;

  const label = formatDate(new Date(year, month, 1), { month: "long", year: "numeric" });

  const previousMonth = () => {
    if (month === 0) onChange(year - 1, 11);
    else onChange(year, month - 1);
  };

  const nextMonth = () => {
    if (isCurrentMonth) return;
    if (month === 11) onChange(year + 1, 0);
    else onChange(year, month + 1);
  };

  const previousYear = () => onChange(year - 1, month);

  const nextYear = () => {
    const newYear = year + 1;
    if (newYear > currentYear) return;
    onChange(newYear, newYear === currentYear && month > currentMonth ? currentMonth : month);
  };

  return (
    <div className="card-float p-3 flex items-center justify-between">
      <div className="flex items-center gap-1">
        <button type="button" onClick={previousYear} aria-label={t("stats.prevYear")} className={navButtonClass}>
          <ChevronsLeft className="h-4 w-4" />
        </button>
        <button type="button" onClick={previousMonth} aria-label={t("stats.prevMonth")} className={navButtonClass}>
          <ChevronLeft className="h-4 w-4" />
        </button>
      </div>

      <span className="font-display text-2xl leading-none font-medium text-foreground text-center">{label}</span>

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={nextMonth}
          disabled={isCurrentMonth}
          aria-label={t("stats.nextMonth")}
          className={navButtonClass}
        >
          <ChevronRight className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={nextYear}
          disabled={year >= currentYear}
          aria-label={t("stats.nextYear")}
          className={navButtonClass}
        >
          <ChevronsRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
