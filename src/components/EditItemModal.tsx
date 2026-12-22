import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useTranslation } from "react-i18next";
import { ItemFields, parseItemGoal } from "@/components/ItemFields";

interface EditItemModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentLabel: string;
  /** Objectif actuel si l'élément est un compteur. */
  currentGoal?: number;
  type: "exercise" | "supplement";
  onSave: (newLabel: string, newGoal?: number) => void;
}

export const EditItemModal = ({
  open,
  onOpenChange,
  currentLabel,
  currentGoal,
  type,
  onSave,
}: EditItemModalProps) => {
  const { t } = useTranslation();
  const [label, setLabel] = useState(currentLabel);
  const [counter, setCounter] = useState(!!currentGoal);
  const [goal, setGoal] = useState(currentGoal ? String(currentGoal) : "");

  useEffect(() => {
    setLabel(currentLabel);
    setCounter(!!currentGoal);
    setGoal(currentGoal ? String(currentGoal) : "");
  }, [currentLabel, currentGoal, open]);

  const parsedGoal = counter ? parseItemGoal(goal) : null;
  const valid = label.trim() !== "" && (!counter || parsedGoal !== null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    onSave(label.trim(), parsedGoal ?? undefined);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-foreground">
            {type === "exercise" ? t("item.editExercise") : t("item.editSupplement")}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-5 mt-2">
          <ItemFields
            idPrefix={`edit-${type}`}
            type={type}
            label={label}
            onLabelChange={setLabel}
            counter={counter}
            onCounterChange={setCounter}
            goal={goal}
            onGoalChange={setGoal}
          />
          <div className="flex gap-3">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => onOpenChange(false)}
            >
              {t("common.cancel")}
            </Button>
            <Button type="submit" className="flex-1" disabled={!valid}>
              {t("common.save")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
