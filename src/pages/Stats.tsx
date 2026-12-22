import { useState, useMemo } from "react";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Cell } from "recharts";
import { Flame, Target, TrendingUp, Pill, Dumbbell, Sparkles } from "lucide-react";
import { BottomNav } from "@/components/BottomNav";
import { MonthHeatmap } from "@/components/MonthHeatmap";
import { ShareMonthButton } from "@/components/ShareMonthButton";
import { MonthNavigator } from "@/components/MonthNavigator";
import { WeeklyTrend } from "@/components/WeeklyTrend";
import { PersonalRecords } from "@/components/PersonalRecords";
import { getCurrentStreak, getMonthDays } from "@/lib/history";
import { loadGoals } from "@/lib/goals";
import { toKm } from "@/lib/day";
import { barClass } from "@/lib/scale";
import { displayItemLabel } from "@/lib/catalog";
import { loadHiddenElements } from "@/lib/elements";
import { loadElementLabels } from "@/lib/elements";
import { BouclierStats } from "@/components/BouclierStats";
import { cureTaskLabel } from "@/lib/cures";
import { formatNumber } from "@/lib/locale";
import { useTranslation } from "react-i18next";



interface DayData {
  pushups: number;
  abs: number;
  squats: number;
  footing?: boolean;
  bikeComplete?: boolean;
  footingKm?: number;
  bikeKm?: number;
  customExercises?: { id: string; label: string; checked: boolean }[];
  supplements?: {
    codLiverOil: boolean;
    pumpkinOil: boolean;
    garlicCapsule: boolean;
    antioxidantTea: boolean;
  };
  customSupplements?: { id: string; label: string; checked: boolean }[];
  activeCure?: string | null;
  cureTasks?: { id: string; label: string }[];
  cureChecked?: { [id: string]: boolean };
}

interface CureTaskStat {
  id: string;
  name: string;
  daysDone: number;
  totalDays: number;
  percentage: number;
}

interface ExerciseStat {
  id: string;
  /** Total du mois en km, si des distances ont été saisies. */
  km?: number;
  name: string;
  emoji: string;
  daysDone: number;
  totalDays: number;
  percentage: number;
}

interface SupplementStat {
  id: string;
  name: string;
  emoji: string;
  daysTaken: number;
  totalDays: number;
  percentage: number;
}

const defaultExercises = [
  { id: "footing", name: "Footing", emoji: "🏃" },
  { id: "bike", name: "Vélo", emoji: "🚴" },
];

const defaultSupplements = [
  { id: "codLiverOil", name: "Huile de foie de morue", emoji: "🐟" },
  { id: "pumpkinOil", name: "Huile de courge", emoji: "🎃" },
  { id: "garlicCapsule", name: "Gélule d'ail", emoji: "🧄" },
  { id: "antioxidantTea", name: "Tisane", emoji: "🍵" },
];

const Stats = () => {
  const { t } = useTranslation();
  // Noms choisis pour les éléments par défaut
  const [labels] = useState(loadElementLabels);
  const today = new Date();
  const currentYear = today.getFullYear();
  const currentMonth = today.getMonth();
  const goals = loadGoals();

  const [viewYear, setViewYear] = useState(currentYear);
  const [viewMonth, setViewMonth] = useState(currentMonth);


  const isCurrentMonth = viewYear === currentYear && viewMonth === currentMonth;
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const getDateRange = (): Date[] => {
    const dates: Date[] = [];
    const lastDay = isCurrentMonth ? today.getDate() : daysInMonth;
    for (let d = 1; d <= lastDay; d++) {
      dates.push(new Date(viewYear, viewMonth, d, 12));
    }
    return dates;
  };

  const getDayData = (date: Date): DayData | null => {
    const key = `longevity-${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
      date.getDate()
    ).padStart(2, "0")}`;
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : null;
  };


  const stats = useMemo(() => {
    const dates = getDateRange();

    let totalPushups = 0;
    let totalAbs = 0;
    let totalSquats = 0;
    let completedDays = 0;
    let currentStreak = 0;
    let tempStreak = 0;

    // Exercise tracking
    const exerciseCounts: Record<string, number> = {};
    const kmTotals: Record<string, number> = { footing: 0, bike: 0 };
    const customExerciseCounts: Record<string, { name: string; count: number }> = {};

    // Supplements tracking
    const supplementCounts: Record<string, number> = {};
    const customSupplementCounts: Record<string, { name: string; count: number }> = {};

    // Cure tracking
    const cureTaskCounts: Record<string, { name: string; count: number; totalDays: number }> = {};
    let cureDaysActive = 0;
    let cureDaysCompleted = 0;

    dates.forEach((date, index) => {
      const dayData = getDayData(date);
      if (dayData) {
        totalPushups += dayData.pushups || 0;
        totalAbs += dayData.abs || 0;
        totalSquats += dayData.squats || 0;
        
        const hasActivity = (dayData.pushups || 0) > 0 || (dayData.abs || 0) > 0 || (dayData.squats || 0) > 0;
        if (hasActivity) {
          completedDays++;
          tempStreak++;
          if (index === dates.length - 1 || index === dates.length - 2) {
            currentStreak = Math.max(currentStreak, tempStreak);
          }
        } else {
          tempStreak = 0;
        }

        // Count default exercises
        if (dayData.footing) {
          exerciseCounts["footing"] = (exerciseCounts["footing"] || 0) + 1;
        }
        if (dayData.bikeComplete) {
          exerciseCounts["bike"] = (exerciseCounts["bike"] || 0) + 1;
        }

        kmTotals.footing += toKm(dayData.footingKm);
        kmTotals.bike += toKm(dayData.bikeKm);

        // Count custom exercises
        if (dayData.customExercises) {
          dayData.customExercises.forEach(ex => {
            if (ex.checked) {
              if (!customExerciseCounts[ex.id]) {
                customExerciseCounts[ex.id] = { name: ex.label, count: 0 };
              }
              customExerciseCounts[ex.id].count++;
            } else if (!customExerciseCounts[ex.id]) {
              // Track the exercise even if not checked (to show it exists)
              customExerciseCounts[ex.id] = { name: ex.label, count: 0 };
            }
          });
        }

        // Count supplements
        if (dayData.supplements) {
          defaultSupplements.forEach(supp => {
            if (dayData.supplements?.[supp.id as keyof typeof dayData.supplements]) {
              supplementCounts[supp.id] = (supplementCounts[supp.id] || 0) + 1;
            }
          });
        }

        // Count custom supplements
        if (dayData.customSupplements) {
          dayData.customSupplements.forEach(cs => {
            if (cs.checked) {
              if (!customSupplementCounts[cs.id]) {
                customSupplementCounts[cs.id] = { name: cs.label, count: 0 };
              }
              customSupplementCounts[cs.id].count++;
            } else if (!customSupplementCounts[cs.id]) {
              // Track the supplement even if not checked
              customSupplementCounts[cs.id] = { name: cs.label, count: 0 };
            }
          });
        }

        // Count cure tasks
        if (dayData.activeCure && dayData.cureTasks && dayData.cureTasks.length > 0) {
          cureDaysActive++;
          let allTasksDone = true;
          
          dayData.cureTasks.forEach(task => {
            // Tâche d'une cure prédéfinie : nom dans la langue active
            const taskName = cureTaskLabel(dayData.activeCure, task);
            const taskKey = `${dayData.activeCure}-${taskName}`;
            if (!cureTaskCounts[taskKey]) {
              cureTaskCounts[taskKey] = { name: taskName, count: 0, totalDays: 0 };
            }
            cureTaskCounts[taskKey].totalDays++;
            
            if (dayData.cureChecked?.[task.id]) {
              cureTaskCounts[taskKey].count++;
            } else {
              allTasksDone = false;
            }
          });
          
          if (allTasksDone && dayData.cureTasks.length > 0) {
            cureDaysCompleted++;
          }
        }
      }
    });

    const totalDays = dates.length;

    // Build exercise stats
    const exercisesStats: ExerciseStat[] = defaultExercises.filter((ex) => !loadHiddenElements().includes(ex.id as never) || (exerciseCounts[ex.id] || 0) > 0).map(ex => ({
      id: ex.id,
      name: labels[ex.id as keyof typeof labels] ?? ex.name,
      emoji: ex.emoji,
      km: Math.round(kmTotals[ex.id] * 100) / 100,
      daysDone: exerciseCounts[ex.id] || 0,
      totalDays,
      percentage: Math.round(((exerciseCounts[ex.id] || 0) / totalDays) * 100),
    }));

    // Add custom exercises
    Object.entries(customExerciseCounts).forEach(([id, data]) => {
      exercisesStats.push({
        id,
        name: displayItemLabel(data.name),
        emoji: "🏋️",
        daysDone: data.count,
        totalDays,
        percentage: Math.round((data.count / totalDays) * 100),
      });
    });

    const avgExerciseRegularity = exercisesStats.length > 0
      ? Math.round(exercisesStats.reduce((acc, e) => acc + e.percentage, 0) / exercisesStats.length)
      : 0;

    // Build supplements stats (un élément masqué n'apparaît que s'il a servi ce mois-ci)
    const hiddenElements: string[] = loadHiddenElements();
    const supplementsStats: SupplementStat[] = defaultSupplements.filter((supp) => !hiddenElements.includes(supp.id) || (supplementCounts[supp.id] || 0) > 0).map(supp => ({
      id: supp.id,
      name: labels[supp.id as keyof typeof labels] ?? supp.name,
      emoji: supp.emoji,
      daysTaken: supplementCounts[supp.id] || 0,
      totalDays,
      percentage: Math.round(((supplementCounts[supp.id] || 0) / totalDays) * 100),
    }));

    // Add custom supplements
    Object.entries(customSupplementCounts).forEach(([id, data]) => {
      supplementsStats.push({
        id,
        name: displayItemLabel(data.name),
        emoji: "💊",
        daysTaken: data.count,
        totalDays,
        percentage: Math.round((data.count / totalDays) * 100),
      });
    });

    const avgSupplementRegularity = supplementsStats.length > 0
      ? Math.round(supplementsStats.reduce((acc, s) => acc + s.percentage, 0) / supplementsStats.length)
      : 0;

    // Build cure stats
    const cureTasksStats: CureTaskStat[] = Object.entries(cureTaskCounts).map(([id, data]) => ({
      id,
      name: data.name,
      daysDone: data.count,
      totalDays: data.totalDays,
      percentage: data.totalDays > 0 ? Math.round((data.count / data.totalDays) * 100) : 0,
    }));

    const avgCureRegularity = cureTasksStats.length > 0
      ? Math.round(cureTasksStats.reduce((acc, c) => acc + c.percentage, 0) / cureTasksStats.length)
      : 0;

    // Complétion moyenne : % d'accomplissement des jours écoulés du mois
    const monthEntries = getMonthDays(viewYear, viewMonth).slice(0, dates.length);
    const avgCompletion = monthEntries.length
      ? Math.round(monthEntries.reduce((acc, e) => acc + (e.progress || 0), 0) / monthEntries.length)
      : 0;

    const hasAnyData = dates.some((d) => getDayData(d) !== null) || monthEntries.some((e) => e.progress > 0);

    return {
      totalPushups,
      totalAbs,
      totalSquats,
      streak: getCurrentStreak(),
      avgCompletion,
      totalDays,
      hasAnyData,
      exercisesStats,
      avgExerciseRegularity,
      supplementsStats,
      avgSupplementRegularity,
      cureTasksStats,
      avgCureRegularity,
      cureDaysActive,
      cureDaysCompleted,
    };
  }, [viewYear, viewMonth]);

  const chartData = useMemo(() => {
    return getDateRange().map((date) => {
      const dayData = getDayData(date);
      return {
        name: String(date.getDate()),
        pushups: dayData?.pushups || 0,
        abs: dayData?.abs || 0,
        squats: dayData?.squats || 0,
      };
    });
  }, [viewYear, viewMonth]);


  const periodLabel = t("stats.thisMonth");
  const goalMultiplier = daysInMonth;

  return (
    <div className="min-h-screen bg-background p-4 pt-safe-4 pb-24">
      <div className="max-w-md mx-auto space-y-6">
        <div className="text-center pt-4">
          <h1 className="font-display text-[32px] leading-tight font-medium text-foreground">{t("stats.title")}</h1>
          <p className="text-[13px] text-muted-foreground">{t("stats.subtitle")}</p>
        </div>

        <MonthNavigator
          year={viewYear}
          month={viewMonth}
          onChange={(y, m) => {
            setViewYear(y);
            setViewMonth(m);
          }}
        />

        {!stats.hasAnyData && (
          <p className="text-center text-xs text-muted-foreground">
            {t("stats.noDataMonth")}
          </p>
        )}

        <PersonalRecords />
        <MonthHeatmap year={viewYear} month={viewMonth} />
        <ShareMonthButton year={viewYear} month={viewMonth} />
        <WeeklyTrend />
        <BouclierStats />


        <div className="grid grid-cols-2 gap-4">
          <div className="card-float p-5 text-center">
            <Flame className="w-5 h-5 text-primary mx-auto mb-2" strokeWidth={1.8} />
            <p className="font-display text-4xl leading-none font-medium text-foreground">{stats.streak}</p>
            <p className="text-xs text-muted-foreground">{t("stats.streakGlobal")}</p>
          </div>
          <div className="card-float p-5 text-center">
            <Target className="w-5 h-5 text-primary mx-auto mb-2" strokeWidth={1.8} />
            <p className="font-display text-4xl leading-none font-medium text-foreground">{stats.avgCompletion}%</p>
            <p className="text-xs text-muted-foreground">{t("stats.completion")}</p>
          </div>
        </div>

        {/* Pushups Chart */}
        <div className="card-float p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[22px] leading-tight text-foreground">{labels.pushups}</h3>
            <span className="text-xs text-muted-foreground">{periodLabel}</span>
          </div>
          <div className="h-32">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 10 }} />
                <YAxis hide />
                <Bar dataKey="pushups" radius={[4, 4, 0, 0]}>
                  {chartData.map((_, index) => (
                    <Cell key={index} fill="hsl(var(--primary))" />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-between text-xs text-muted-foreground mt-2">
            <span>{t("stats.goal", { value: formatNumber(goals.pushups * goalMultiplier) })}</span>
            <span>{t("stats.total", { value: formatNumber(stats.totalPushups) })}</span>
          </div>

        </div>

        {/* Abs Chart */}
        <div className="card-float p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[22px] leading-tight text-foreground">{labels.abs}</h3>
            <span className="text-xs text-muted-foreground">{periodLabel}</span>
          </div>
          <div className="h-32">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 10 }} />
                <YAxis hide />
                <Bar dataKey="abs" radius={[4, 4, 0, 0]}>
                  {chartData.map((_, index) => (
                    <Cell key={index} fill="hsl(var(--success-4))" />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-between text-xs text-muted-foreground mt-2">
            <span>{t("stats.goal", { value: formatNumber(goals.abs * goalMultiplier) })}</span>
            <span>{t("stats.total", { value: formatNumber(stats.totalAbs) })}</span>
          </div>

        </div>

        {/* Squats Chart */}
        <div className="card-float p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[22px] leading-tight text-foreground">{labels.squats}</h3>
            <span className="text-xs text-muted-foreground">{periodLabel}</span>
          </div>
          <div className="h-32">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 10 }} />
                <YAxis hide />
                <Bar dataKey="squats" radius={[4, 4, 0, 0]}>
                  {chartData.map((_, index) => (
                    <Cell key={index} fill="hsl(var(--primary))" />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-between text-xs text-muted-foreground mt-2">
            <span>{t("stats.goal", { value: formatNumber(goals.squats * goalMultiplier) })}</span>
            <span>{t("stats.total", { value: formatNumber(stats.totalSquats) })}</span>
          </div>

        </div>

        {/* Exercises Tracking Table */}
        <div className="card-float p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Dumbbell className="w-5 h-5 text-primary" strokeWidth={1.8} />
              <h3 className="text-[22px] leading-tight text-foreground">{t("stats.exercises")}</h3>
            </div>
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-success-5" />
              <span className="text-xs font-medium text-success-5">{stats.avgExerciseRegularity}%</span>
            </div>
          </div>

          {stats.exercisesStats.length > 0 ? (
            <div className="space-y-3">
              {stats.exercisesStats.map((ex) => (
                <div key={ex.id} className="space-y-1">
                  <div className="flex items-start justify-between gap-3 text-sm">
                    <span className="text-foreground">
                      {ex.emoji} {ex.name}
                    </span>
                    <span className="shrink-0 text-muted-foreground">
                      {ex.km ? `${t("distance.value", { value: formatNumber(ex.km) })} · ` : ""}
                      {ex.daysDone}/{ex.totalDays}
                      {ex.percentage === 100 && " ⭐"}
                    </span>
                  </div>
                  <div className="h-1 bg-secondary rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${barClass(ex.percentage)}`}
                      style={{ width: `${ex.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-4">
              {t("stats.noExercises")}
            </p>
          )}
        </div>

        {/* Supplements Tracking Table */}
        <div className="card-float p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Pill className="w-5 h-5 text-primary" strokeWidth={1.8} />
              <h3 className="text-[22px] leading-tight text-foreground">{t("stats.supplements")}</h3>
            </div>
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-success-5" />
              <span className="text-xs font-medium text-success-5">{stats.avgSupplementRegularity}%</span>
            </div>
          </div>

          {stats.supplementsStats.length > 0 ? (
            <div className="space-y-3">
              {stats.supplementsStats.map((supp) => (
                <div key={supp.id} className="space-y-1">
                  <div className="flex items-start justify-between gap-3 text-sm">
                    <span className="text-foreground">
                      {supp.emoji} {supp.name}
                    </span>
                    <span className="shrink-0 text-muted-foreground">
                      {supp.daysTaken}/{supp.totalDays}
                      {supp.percentage === 100 && " ⭐"}
                    </span>
                  </div>
                  <div className="h-1 bg-secondary rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${barClass(supp.percentage)}`}
                      style={{ width: `${supp.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-4">
              {t("stats.noSupplements")}
            </p>
          )}
        </div>

        {/* Cure Tracking Section */}
        {stats.cureTasksStats.length > 0 && (
          <div className="card-float p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-primary" strokeWidth={1.8} />
                <h3 className="text-[22px] leading-tight text-foreground">{t("stats.cures")}</h3>
              </div>
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-success-5" />
                <span className="text-xs font-medium text-success-5">{stats.avgCureRegularity}%</span>
              </div>
            </div>

            <div className="flex gap-4 mb-4 text-xs">
              <div className="flex items-center gap-1">
                <span className="text-muted-foreground">{t("stats.activeDays")}</span>
                <span className="font-normal text-foreground">{stats.cureDaysActive}</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="text-muted-foreground">{t("stats.fullDays")}</span>
                <span className="font-normal text-success-5">{stats.cureDaysCompleted}</span>
              </div>
            </div>

            <div className="space-y-3">
              {stats.cureTasksStats.map((task) => (
                <div key={task.id} className="space-y-1">
                  <div className="flex items-start justify-between gap-3 text-sm">
                    <span className="text-foreground">
                      ✨ {task.name}
                    </span>
                    <span className="shrink-0 text-muted-foreground">
                      {task.daysDone}/{task.totalDays}
                      {task.percentage === 100 && " ⭐"}
                    </span>
                  </div>
                  <div className="h-1 bg-secondary rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${barClass(task.percentage)}`}
                      style={{ width: `${task.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <BottomNav />
    </div>
  );
};

export default Stats;
