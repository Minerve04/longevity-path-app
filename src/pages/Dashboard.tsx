import { useCallback, useState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import {
  Dumbbell,
  Sparkles,
  Footprints,
  Fish,
  Droplets,
  Pill,
  CupSoda,
  Leaf,
  Check,
  PartyPopper,
  Target,
  Pencil,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { Counter } from "@/components/Counter";
import { TimerCard } from "@/components/TimerCard";
import { CheckItem } from "@/components/CheckItem";
import { DistanceField } from "@/components/DistanceField";
import { AddItemModal } from "@/components/AddItemModal";
import { EditItemModal } from "@/components/EditItemModal";
import { SortableItem } from "@/components/SortableItem";
import { CureModal } from "@/components/CureModal";
import { BottomNav } from "@/components/BottomNav";
import { loadGoals, Goals } from "@/lib/goals";
import { saveDayEntry, getCurrentStreak, getEntry, toDateKey } from "@/lib/history";
import { DayState, isCounterItem, loadDayState, saveDayState } from "@/lib/day";
import { isExerciseDay } from "@/lib/nudge";
import { NudgeBanner } from "@/components/NudgeBanner";
import { displayItemLabel } from "@/lib/catalog";
import { loadElementLabels, loadHiddenElements } from "@/lib/elements";
import { computeProgress, counterSteps } from "@/lib/progress";
import { celebrate } from "@/lib/celebrate";
import { StreakBadge } from "@/components/StreakBadge";
import { maybeAskForReview } from "@/lib/review";
import { GoalsEditor } from "@/components/GoalsEditor";
import { haptic } from "@/lib/haptics";
import { Bouclier } from "@/components/Bouclier";
import { formatDate, formatNumber } from "@/lib/locale";
import { isHealthEnabled, mergeActivity, readDayActivity, takeNewActivity } from "@/lib/health";
import { cureTaskLabel } from "@/lib/cures";

interface CustomItem {
  id: string;
  label: string;
  /** Objectif par jour : l'élément est alors un compteur chiffré. */
  goal?: number;
}

interface DailyCheckedState {
  [id: string]: boolean;
}

// Storage keys (préfixes historiques conservés pour ne pas perdre les données)
const CUSTOM_EXERCISES_KEY = "hero-custom-exercises";
const CUSTOM_SUPPLEMENTS_KEY = "hero-custom-supplements";

/** Nom traduit pour un élément du catalogue jamais renommé. */
const withShownLabel = (item: CustomItem): CustomItem => ({ ...item, label: displayItemLabel(item.label) });

const readCustomItems = (key: string): CustomItem[] => {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const Dashboard = () => {
  const { t } = useTranslation();
  // Journée affichée (date locale) et son état enregistré
  const [initial] = useState(() => {
    const now = new Date();
    return { key: toDateKey(now), day: loadDayState(now) };
  });
  const [dayKey, setDayKey] = useState(initial.key);

  // Sport state
  const [pushups, setPushups] = useState(initial.day.pushups);
  const [abs, setAbs] = useState(initial.day.abs);
  const [squats, setSquats] = useState(initial.day.squats);
  const [footing, setFooting] = useState(initial.day.footing);
  const [bikeComplete, setBikeComplete] = useState(initial.day.bikeComplete);
  // Distances facultatives (km)
  const [footingKm, setFootingKm] = useState(initial.day.footingKm);
  const [bikeKm, setBikeKm] = useState(initial.day.bikeKm);

  // Persistent custom items (labels only)
  const [customExercises, setCustomExercises] = useState<CustomItem[]>(() =>
    readCustomItems(CUSTOM_EXERCISES_KEY)
  );
  const [customSupplements, setCustomSupplements] = useState<CustomItem[]>(() =>
    readCustomItems(CUSTOM_SUPPLEMENTS_KEY)
  );

  // Daily checked states for custom items
  const [exerciseChecked, setExerciseChecked] = useState<DailyCheckedState>(
    initial.day.exerciseChecked
  );
  const [supplementChecked, setSupplementChecked] = useState<DailyCheckedState>(
    initial.day.supplementChecked
  );

  // Valeur du jour des compteurs personnalisés
  const [counterValues, setCounterValues] = useState<Record<string, number>>(
    initial.day.counterValues
  );
  const setCounterValue = (id: string, value: number) =>
    setCounterValues((prev) => ({ ...prev, [id]: value }));

  // Nutrition state
  const [supplements, setSupplements] = useState(initial.day.supplements);

  // Cure state
  const [activeCure, setActiveCure] = useState<string | null>(initial.day.activeCure);
  const [cureTasks, setCureTasks] = useState<CustomItem[]>(initial.day.cureTasks);
  const [cureChecked, setCureChecked] = useState<DailyCheckedState>(initial.day.cureChecked);

  // Éléments par défaut masqués depuis Paramètres
  const [hidden] = useState(loadHiddenElements);
  const shown = (id: (typeof hidden)[number]) => !hidden.includes(id);
  // Noms des éléments par défaut (renommables depuis Paramètres)
  const [labels] = useState(loadElementLabels);

  // Edit modal state
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<{ id: string; label: string; goal?: number; type: "exercise" | "supplement" } | null>(null);

  // Goals
  const [goals, setGoals] = useState<Goals>(loadGoals);

  // Validation de la journée + série
  const [dayValidated, setDayValidated] = useState(
    () => getEntry(initial.key)?.validated ?? false
  );
  const [streak, setStreak] = useState(() => getCurrentStreak());

  // Accès rapide aux objectifs
  const [goalsEditorOpen, setGoalsEditorOpen] = useState(false);

  // Lueur de la jauge lorsque le % progresse
  const [gaugeGlow, setGaugeGlow] = useState(false);


  // DnD sensors
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // État complet de la journée affichée
  const day: DayState = {
    pushups,
    abs,
    squats,
    footing,
    bikeComplete,
    footingKm,
    bikeKm,
    supplements,
    exerciseChecked,
    supplementChecked,
    counterValues,
    activeCure,
    cureTasks,
    cureChecked,
  };

  // Save daily progress — toujours sous la clé de la journée affichée
  useEffect(() => {
    saveDayState(dayKey, day, customExercises, customSupplements);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dayKey, pushups, abs, squats, footing, bikeComplete, footingKm, bikeKm, supplements, exerciseChecked, supplementChecked, counterValues, customExercises, customSupplements, activeCure, cureTasks, cureChecked]);

  // Save persistent custom items
  useEffect(() => {
    localStorage.setItem(CUSTOM_EXERCISES_KEY, JSON.stringify(customExercises));
  }, [customExercises]);

  useEffect(() => {
    localStorage.setItem(CUSTOM_SUPPLEMENTS_KEY, JSON.stringify(customSupplements));
  }, [customSupplements]);

  const toggleSupplement = (key: keyof typeof supplements) => {
    setSupplements((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const addCustomExercise = (label: string, goal?: number) => {
    const newItem: CustomItem = { id: Date.now().toString(), label, ...(goal ? { goal } : {}) };
    setCustomExercises((prev) => [...prev, newItem]);
  };

  const removeCustomExercise = (id: string) => {
    setCustomExercises((prev) => prev.filter((item) => item.id !== id));
    setCounterValues((prev) => {
      const { [id]: _removed, ...rest } = prev;
      return rest;
    });
    setExerciseChecked((prev) => {
      const { [id]: _, ...rest } = prev;
      return rest;
    });
  };

  const toggleCustomExercise = (id: string) => {
    setExerciseChecked((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const editCustomExercise = (id: string, newLabel: string, goal?: number) => {
    setCustomExercises((prev) =>
      prev.map((item) =>
        item.id === id ? { id, label: newLabel, ...(goal ? { goal } : {}) } : item
      )
    );
  };

  const addCustomSupplement = (label: string, goal?: number) => {
    const newItem: CustomItem = { id: Date.now().toString(), label, ...(goal ? { goal } : {}) };
    setCustomSupplements((prev) => [...prev, newItem]);
  };

  const removeCustomSupplement = (id: string) => {
    setCustomSupplements((prev) => prev.filter((item) => item.id !== id));
    setCounterValues((prev) => {
      const { [id]: _removed, ...rest } = prev;
      return rest;
    });
    setSupplementChecked((prev) => {
      const { [id]: _, ...rest } = prev;
      return rest;
    });
  };

  const toggleCustomSupplement = (id: string) => {
    setSupplementChecked((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const editCustomSupplement = (id: string, newLabel: string, goal?: number) => {
    setCustomSupplements((prev) =>
      prev.map((item) =>
        item.id === id ? { id, label: newLabel, ...(goal ? { goal } : {}) } : item
      )
    );
  };

  const openEditModal = (item: CustomItem, type: "exercise" | "supplement") => {
    setEditingItem({ ...item, type });
    setEditModalOpen(true);
  };

  const handleEditSave = (newLabel: string, newGoal?: number) => {
    if (!editingItem) return;
    if (editingItem.type === "exercise") {
      editCustomExercise(editingItem.id, newLabel, newGoal);
    } else {
      editCustomSupplement(editingItem.id, newLabel, newGoal);
    }
  };

  const handleExerciseDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      setCustomExercises((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  const handleSupplementDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      setCustomSupplements((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  const handleActivateCure = (cureId: string, tasks: string[], duration: number) => {
    setActiveCure(cureId);
    setCureTasks(
      tasks.map((label, i) => ({
        id: `cure-${i}`,
        label,
      }))
    );
    setCureChecked({});
  };

  const handleDeactivateCure = () => {
    setActiveCure(null);
    setCureTasks([]);
    setCureChecked({});
  };

  const toggleCureTask = (id: string) => {
    setCureChecked((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Stable : le minuteur s'en sert dans un effet
  const handleBikeComplete = useCallback((complete: boolean) => {
    if (!complete) setBikeKm(0);
    setBikeComplete(complete);
  }, []);

  // Calculate progress (compteurs au prorata, éléments masqués exclus)
  const {
    sportPct,
    nutritionPct,
    curePct,
    sportTotal,
    nutritionTotal,
    doneTasks,
    totalTasks,
    dayProgress,
  } = computeProgress({ day, goals, hidden, customExercises, customSupplements });


  // Lueur douce sur la jauge quand le % progresse
  const prevProgressRef = useRef(dayProgress);
  useEffect(() => {
    if (dayProgress > prevProgressRef.current) {
      setGaugeGlow(true);
      const t = setTimeout(() => setGaugeGlow(false), 950);
      prevProgressRef.current = dayProgress;
      return () => clearTimeout(t);
    }
    prevProgressRef.current = dayProgress;
  }, [dayProgress]);

  const handleValidateDay = () => {
    haptic("success");

    saveDayEntry({
      date: dayKey,
      progress: dayProgress,
      done: Math.round(doneTasks),
      total: totalTasks,
      validated: true,
    });
    setDayValidated(true);
    const newStreak = getCurrentStreak();
    setStreak(newStreak);
    celebrate("big");
    toast.success(t("dashboard.toast.validatedTitle"), {
      description:
        newStreak > 1
          ? t("dashboard.toast.streak", { count: newStreak })
          : t("dashboard.toast.firstDay"),
    });
  };

  // Après 7 jours de série, une seule demande d'avis sur le store (laissons d'abord passer la fête)
  useEffect(() => {
    const timer = window.setTimeout(() => void maybeAskForReview(streak), 2500);
    return () => window.clearTimeout(timer);
  }, [streak]);

  // Historique du jour tenu à jour en continu
  useEffect(() => {
    if (totalTasks === 0) return;
    saveDayEntry({
      date: dayKey,
      progress: dayProgress,
      done: Math.round(doneTasks),
      total: totalTasks,
      validated: dayValidated,
    });
    setStreak(getCurrentStreak());
  }, [dayKey, dayProgress, doneTasks, totalTasks, dayValidated]);

  // Célébration lorsqu'une section atteint 100 %
  const celebratedRef = useRef<Record<string, boolean>>({});

  useEffect(() => {
    const sections: { key: string; pct: number; label: string; message: string }[] = [
      {
        key: "sport",
        pct: sportPct,
        label: t("dashboard.toast.sportTitle"),
        message: t("dashboard.toast.sportText"),
      },
      {
        key: "nutrition",
        pct: nutritionPct,
        label: t("dashboard.toast.nutritionTitle"),
        message: t("dashboard.toast.nutritionText"),
      },
      ...(cureTasks.length
        ? [
            {
              key: "cure",
              pct: curePct,
              label: t("dashboard.toast.cureTitle"),
              message: t("dashboard.toast.cureText"),
            },
          ]
        : []),
    ];
    sections.forEach((section) => {
      if (section.pct >= 100 && !celebratedRef.current[section.key]) {
        celebratedRef.current[section.key] = true;
        celebrate("small");
        toast.success(section.label, { description: section.message });
      } else if (section.pct < 100) {
        celebratedRef.current[section.key] = false;
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sportPct, nutritionPct, curePct, cureTasks.length]);

  // Changement de jour (appli restée ouverte après minuit ou revenue au premier
  // plan le lendemain) : on charge la nouvelle journée sans toucher à la veille.
  const dayKeyRef = useRef(dayKey);
  dayKeyRef.current = dayKey;
  useEffect(() => {
    const checkDayChange = () => {
      const now = new Date();
      const key = toDateKey(now);
      if (key === dayKeyRef.current) return;
      dayKeyRef.current = key;

      // Journée neuve : compteurs à zéro, cases décochées, cure active conservée
      const next = loadDayState(now);
      setPushups(next.pushups);
      setAbs(next.abs);
      setSquats(next.squats);
      setFooting(next.footing);
      setBikeComplete(next.bikeComplete);
      setFootingKm(next.footingKm);
      setBikeKm(next.bikeKm);
      setSupplements(next.supplements);
      setExerciseChecked(next.exerciseChecked);
      setSupplementChecked(next.supplementChecked);
      setCounterValues(next.counterValues);
      setActiveCure(next.activeCure);
      setCureTasks(next.cureTasks);
      setCureChecked(next.cureChecked);
      setDayValidated(getEntry(key)?.validated ?? false);
      setStreak(getCurrentStreak());
      celebratedRef.current = {};
      setDayKey(key);
    };

    const interval = setInterval(checkDayChange, 60000);
    document.addEventListener("visibilitychange", checkDayChange);
    window.addEventListener("focus", checkDayChange);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", checkDayChange);
      window.removeEventListener("focus", checkDayChange);
    };
  }, []);

  // Health Connect : séances de course et de vélo du jour cochées automatiquement,
  // sans jamais décocher ni écraser une distance saisie à la main.
  const [healthSteps, setHealthSteps] = useState(0);
  const sportRef = useRef({ footing, footingKm, bikeComplete, bikeKm });
  sportRef.current = { footing, footingKm, bikeComplete, bikeKm };
  useEffect(() => {
    setHealthSteps(0);
    if (!isHealthEnabled()) return;
    let active = true;
    const sync = async () => {
      const activity = await readDayActivity(new Date());
      if (!active || !activity || toDateKey(new Date()) !== dayKeyRef.current) return;
      setHealthSteps(activity.steps);
      const current = sportRef.current;
      const next = mergeActivity(current, takeNewActivity(dayKeyRef.current, activity));
      if (next.footing !== current.footing) setFooting(next.footing);
      if (next.footingKm !== current.footingKm) setFootingKm(next.footingKm);
      if (next.bikeComplete !== current.bikeComplete) setBikeComplete(next.bikeComplete);
      if (next.bikeKm !== current.bikeKm) setBikeKm(next.bikeKm);
      if ((next.footing && !current.footing) || (next.bikeComplete && !current.bikeComplete)) {
        toast.success(t("health.synced"));
      }
    };
    sync();
    const onVisible = () => {
      if (document.visibilityState === "visible") sync();
    };
    document.addEventListener("visibilitychange", onVisible);
    const interval = setInterval(sync, 5 * 60000);
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", onVisible);
      clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dayKey]);

  // Compteur personnalisé : mêmes boutons que les compteurs d'origine, pas adaptés à l'objectif
  const renderCustomCounter = (
    item: CustomItem,
    type: "exercise" | "supplement",
    onRemove: (id: string) => void
  ) => {
    const steps = counterSteps(item.goal);
    return (
      <Counter
        label={item.label}
        goal={item.goal}
        value={counterValues[item.id] || 0}
        onChange={(value) => setCounterValue(item.id, value)}
        increments={steps.increments}
        decrement={steps.decrement}
        actions={
          <>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t("item.edit", { label: item.label })}
              className="h-8 w-8 text-muted-foreground hover:text-foreground"
              onClick={() => openEditModal(item, type)}
            >
              <Pencil className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t("item.remove", { label: item.label })}
              className="h-8 w-8 text-muted-foreground hover:text-destructive"
              onClick={() => onRemove(item.id)}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </>
        }
      />
    );
  };

  return (
    <div className="min-h-screen bg-background pb-44">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-background/95 backdrop-blur-xl border-b border-border px-4 pt-safe-4 pb-4">
        <div className="max-w-md mx-auto">
          <div className="flex items-end justify-between">
            <div>
              <div className="flex items-center gap-2">
                <img src="/ulysse-helmet.png" alt="" className="h-7 w-7" />
                <h1 className="font-display text-[32px] leading-none font-medium text-foreground">
                  Ulysse
                </h1>
              </div>
              <p className="mt-1.5 text-[13px] text-muted-foreground">
                {formatDate(new Date(), {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                })}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setGoalsEditorOpen(true)}
                aria-label={t("dashboard.setGoals")}
                className="h-10 w-10 rounded-full bg-secondary flex items-center justify-center text-primary transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                <Target className="h-[18px] w-[18px]" strokeWidth={1.8} />
              </button>
              <div className="flex flex-col items-end gap-1.5">
                <StreakBadge streak={streak} />
                <span className="font-display text-[40px] leading-none font-medium text-foreground">
                  {dayProgress}%
                </span>
              </div>
            </div>
          </div>

          {/* Jauge d'énergie du jour */}
          <div className="mt-3 h-1.5 rounded-full bg-secondary overflow-hidden">
            <div
              className={`h-full rounded-full bg-gold transition-all duration-700 ease-out ${
                gaugeGlow ? "animate-gauge-glow" : ""
              }`}
              style={{ width: `${Math.max(dayProgress, 3)}%` }}
            />
          </div>

          <p className="mt-2 text-xs text-muted-foreground">
            {t("dashboard.actionsDone", { done: Math.round(doneTasks), total: totalTasks })}
          </p>
        </div>
      </header>

      <main className="max-w-md mx-auto px-4 py-6 space-y-8">
        {/* Bouclier anti-tentation */}
        <Bouclier />

        {/* Cure Button */}
        <CureModal
          activeCure={activeCure}
          onActivate={handleActivateCure}
          onDeactivate={handleDeactivateCure}
        />

        {/* Cure Tasks */}
        {cureTasks.length > 0 && (
          <section className="space-y-3 animate-slide-up">
            <h2 className="font-display text-[28px] leading-tight font-medium text-foreground">
              {t("dashboard.sections.cure")}
            </h2>
            <div className="space-y-3">
              {cureTasks.map((task) => (
                <CheckItem
                  key={task.id}
                  label={cureTaskLabel(activeCure, task)}
                  checked={cureChecked[task.id] || false}
                  onToggle={() => toggleCureTask(task.id)}
                  variant="cure"
                  icon={Sparkles}
                />
              ))}
            </div>
          </section>
        )}

        {/* Sport Section */}
        <section className="space-y-3">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-display text-[28px] leading-tight font-medium text-foreground">
              {t("dashboard.sections.sport")}
            </h2>
            {sportTotal > 0 && (
              <span className="text-xs font-medium text-gold-text">{sportPct}%</span>
            )}
          </div>

          <NudgeBanner
            dayKey={dayKey}
            exercisedToday={isExerciseDay(day, customExercises.map((item) => item.id))}
          />

          {shown("pushups") && (
            <Counter
              label={labels.pushups}
              goal={goals.pushups}
              value={pushups}
              onChange={setPushups}
              increments={[20, 50]}
            />
          )}

          {shown("abs") && (
            <Counter
              label={labels.abs}
              goal={goals.abs}
              value={abs}
              onChange={setAbs}
              increments={[20, 50]}
            />
          )}

          {shown("squats") && (
            <Counter
              label={labels.squats}
              goal={goals.squats}
              value={squats}
              onChange={setSquats}
              increments={[20, 50]}
            />
          )}

          {healthSteps > 0 && (
            <p className="text-xs text-muted-foreground px-1">
              {t("health.steps", { steps: formatNumber(healthSteps) })} · {t("health.stepsSource")}
            </p>
          )}

          {shown("footing") && (
            <CheckItem
              label={labels.footing}
              checked={footing}
              onToggle={() => {
                if (footing) setFootingKm(0);
                setFooting(!footing);
              }}
              variant="sport"
              icon={Footprints}
              footer={
                <DistanceField
                  label={labels.footing}
                  value={footingKm}
                  onChange={(km) => {
                    setFootingKm(km);
                    // Une distance saisie vaut activité faite
                    if (km > 0) setFooting(true);
                  }}
                />
              }
            />
          )}

          {shown("bike") && (
            <TimerCard
              key={dayKey}
              label={labels.bike}
              duration={goals.bikeDuration * 60}
              isComplete={bikeComplete}
              onComplete={handleBikeComplete}
              footer={
                <DistanceField
                  label={labels.bike}
                  value={bikeKm}
                  onChange={(km) => {
                    setBikeKm(km);
                    if (km > 0) setBikeComplete(true);
                  }}
                />
              }
            />
          )}

          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleExerciseDragEnd}
          >
            <SortableContext
              items={customExercises.map((e) => e.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-3">
                {customExercises.map(withShownLabel).map((exercise) =>
                  isCounterItem(exercise) ? (
                    <SortableItem key={exercise.id} id={exercise.id} label={exercise.label}>
                      {renderCustomCounter(exercise, "exercise", removeCustomExercise)}
                    </SortableItem>
                  ) : (
                    <SortableItem
                      key={exercise.id}
                      id={exercise.id}
                      label={exercise.label}
                      checked={exerciseChecked[exercise.id] || false}
                      onToggle={() => toggleCustomExercise(exercise.id)}
                      onEdit={() => openEditModal(exercise, "exercise")}
                      onRemove={() => removeCustomExercise(exercise.id)}
                      variant="sport"
                      icon={Dumbbell}
                    />
                  )
                )}
              </div>
            </SortableContext>
          </DndContext>

          <AddItemModal onAdd={addCustomExercise} type="exercise" existing={customExercises.map((item) => item.label)} />
        </section>

        {/* Nutrition Section */}
        <section className="space-y-3">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-display text-[28px] leading-tight font-medium text-foreground">
              {t("dashboard.sections.nutrition")}
            </h2>
            {nutritionTotal > 0 && (
              <span className="text-xs font-medium text-gold-text">{nutritionPct}%</span>
            )}
          </div>

          {shown("codLiverOil") && (
            <CheckItem
              label={labels.codLiverOil}
              checked={supplements.codLiverOil}
              onToggle={() => toggleSupplement("codLiverOil")}
              variant="supplement"
              icon={Fish}
            />
          )}
          {shown("pumpkinOil") && (
            <CheckItem
              label={labels.pumpkinOil}
              checked={supplements.pumpkinOil}
              onToggle={() => toggleSupplement("pumpkinOil")}
              variant="supplement"
              icon={Droplets}
            />
          )}
          {shown("garlicCapsule") && (
            <CheckItem
              label={labels.garlicCapsule}
              checked={supplements.garlicCapsule}
              onToggle={() => toggleSupplement("garlicCapsule")}
              variant="supplement"
              icon={Pill}
            />
          )}
          {shown("antioxidantTea") && (
            <CheckItem
              label={labels.antioxidantTea}
              checked={supplements.antioxidantTea}
              onToggle={() => toggleSupplement("antioxidantTea")}
              variant="supplement"
              icon={CupSoda}
            />
          )}

          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleSupplementDragEnd}
          >
            <SortableContext
              items={customSupplements.map((s) => s.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-3">
                {customSupplements.map(withShownLabel).map((supplement) =>
                  isCounterItem(supplement) ? (
                    <SortableItem key={supplement.id} id={supplement.id} label={supplement.label}>
                      {renderCustomCounter(supplement, "supplement", removeCustomSupplement)}
                    </SortableItem>
                  ) : (
                    <SortableItem
                      key={supplement.id}
                      id={supplement.id}
                      label={supplement.label}
                      checked={supplementChecked[supplement.id] || false}
                      onToggle={() => toggleCustomSupplement(supplement.id)}
                      onEdit={() => openEditModal(supplement, "supplement")}
                      onRemove={() => removeCustomSupplement(supplement.id)}
                      variant="supplement"
                      icon={Leaf}
                    />
                  )
                )}
              </div>
            </SortableContext>
          </DndContext>

          <AddItemModal onAdd={addCustomSupplement} type="supplement" existing={customSupplements.map((item) => item.label)} />
        </section>
      </main>

      {/* CTA : Valider ma journée */}
      <div className="fixed bottom-safe-16 left-0 right-0 z-40 px-4 pb-3 pt-3 bg-background/95 backdrop-blur-xl">
        <div className="max-w-md mx-auto">
          <button
            onClick={handleValidateDay}
            disabled={dayProgress === 0}
            className={`w-full h-[54px] rounded-full text-base font-medium flex items-center justify-center gap-2 transition-all duration-300 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
              dayProgress === 0
                ? "bg-secondary text-muted-foreground"
                : "bg-primary text-primary-foreground"
            }`}
          >
            {dayValidated ? (
              <>
                <PartyPopper className="h-5 w-5" />
                {t("dashboard.validated")}
              </>
            ) : (
              <>
                <Check className="h-5 w-5" strokeWidth={2.2} />
                {t("dashboard.validate")}
              </>
            )}
          </button>
        </div>
      </div>

      <BottomNav />

      {/* Edit Modal */}
      {editingItem && (
        <EditItemModal
          open={editModalOpen}
          onOpenChange={setEditModalOpen}
          currentLabel={editingItem.label}
          currentGoal={editingItem.goal}
          type={editingItem.type}
          onSave={handleEditSave}
        />
      )}

      {/* Réglage rapide des objectifs */}
      <GoalsEditor
        open={goalsEditorOpen}
        onOpenChange={setGoalsEditorOpen}
        onSave={() => setGoals(loadGoals())}
      />

    </div>
  );
};

export default Dashboard;
