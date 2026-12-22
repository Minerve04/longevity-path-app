import { useState } from "react";
import { CopyCheck, Save, Repeat } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { applyRoutine, loadRoutine, saveRoutineFromToday, Routine } from "@/lib/routine";
import { haptic } from "@/lib/haptics";
import { useTranslation } from "react-i18next";

export const RoutineCard = () => {
  const { t } = useTranslation();
  const [routine, setRoutine] = useState<Routine | null>(loadRoutine);

  const handleSave = () => {
    haptic("light");
    setRoutine(saveRoutineFromToday());
    toast.success(t("routine.savedTitle"), {
      description: t("routine.savedText"),
    });
  };

  const handleApply = () => {
    haptic("success");
    if (!applyRoutine()) {
      toast.error(t("routine.none"));
      return;
    }
    toast.success(t("routine.applied"));
    setTimeout(() => {
      window.location.href = "/";
    }, 600);
  };

  return (
    <div className="bg-card border border-border rounded-2xl p-5 space-y-3">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 shrink-0 rounded-full bg-secondary flex items-center justify-center">
          <Repeat className="h-5 w-5 text-primary" />
        </div>
        <div>
          <h2 className="text-[22px] leading-tight text-foreground">{t("routine.title")}</h2>
          <p className="text-xs text-muted-foreground">
            {routine
              ? t("routine.summary", {
                  exercises: routine.exercises.length,
                  supplements: routine.supplements.length,
                  tasks: routine.cureTasks.length,
                })
              : t("routine.empty")}
          </p>
        </div>
      </div>

      <div className="flex gap-2">
        <Button variant="outline" size="sm" className="flex-1" onClick={handleSave}>
          <Save className="h-4 w-4 mr-1.5" />
          {t("common.save")}
        </Button>
        <Button
          size="sm"
          className="flex-1"
          onClick={handleApply}
          disabled={!routine}
        >
          <CopyCheck className="h-4 w-4 mr-1.5" />
          {t("routine.apply")}
        </Button>
      </div>
    </div>
  );
};
