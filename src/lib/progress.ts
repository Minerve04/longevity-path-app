// Calcul du pourcentage du jour et des sections.
import type { Goals } from "@/lib/goals";
import type { DayItem, DayState, SupplementsState } from "@/lib/day";
import type { ElementId } from "@/lib/elements";

export interface ProgressInput {
  day: DayState;
  goals: Goals;
  hidden: ElementId[];
  customExercises: DayItem[];
  customSupplements: DayItem[];
}

export interface Progress {
  sportPct: number;
  nutritionPct: number;
  curePct: number;
  sportTotal: number;
  nutritionTotal: number;
  /** Somme fractionnaire exacte des actions accomplies. */
  doneTasks: number;
  totalTasks: number;
  dayProgress: number;
}

/** Contribution au prorata d'un compteur chiffré, plafonnée à 1. */
export const ratio = (value: number, goal: number): number =>
  goal > 0 ? Math.min(Math.max(value, 0) / goal, 1) : 0;

const pct = (done: number, total: number): number =>
  total ? Math.round((done / total) * 100) : 0;

const SUPPLEMENT_IDS: (keyof SupplementsState)[] = [
  "codLiverOil",
  "pumpkinOil",
  "garlicCapsule",
  "antioxidantTea",
];

export const computeProgress = ({
  day,
  goals,
  hidden,
  customExercises,
  customSupplements,
}: ProgressInput): Progress => {
  const shown = (id: ElementId) => !hidden.includes(id);

  // Sport : compteurs au prorata, le reste en tout ou rien. Les éléments masqués ne comptent pas.
  const sportParts: number[] = [];
  if (shown("pushups")) sportParts.push(ratio(day.pushups, goals.pushups));
  if (shown("abs")) sportParts.push(ratio(day.abs, goals.abs));
  if (shown("squats")) sportParts.push(ratio(day.squats, goals.squats));
  if (shown("footing")) sportParts.push(day.footing ? 1 : 0);
  if (shown("bike")) sportParts.push(day.bikeComplete ? 1 : 0);
  customExercises.forEach((e) => sportParts.push(day.exerciseChecked[e.id] ? 1 : 0));
  const sportDone = sportParts.reduce((a, b) => a + b, 0);

  const nutritionParts: number[] = [];
  SUPPLEMENT_IDS.forEach((id) => {
    if (shown(id)) nutritionParts.push(day.supplements[id] ? 1 : 0);
  });
  customSupplements.forEach((s) => nutritionParts.push(day.supplementChecked[s.id] ? 1 : 0));
  const nutritionDone = nutritionParts.reduce((a, b) => a + b, 0);

  const cureDone = day.cureTasks.filter((t) => day.cureChecked[t.id]).length;

  const totalTasks = sportParts.length + nutritionParts.length + day.cureTasks.length;
  const doneTasks = sportDone + nutritionDone + cureDone;

  return {
    sportPct: pct(sportDone, sportParts.length),
    nutritionPct: pct(nutritionDone, nutritionParts.length),
    curePct: pct(cureDone, day.cureTasks.length),
    sportTotal: sportParts.length,
    nutritionTotal: nutritionParts.length,
    doneTasks,
    totalTasks,
    dayProgress: pct(doneTasks, totalTasks),
  };
};
