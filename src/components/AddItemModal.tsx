import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useTranslation } from "react-i18next";
import { ItemFields, parseItemGoal } from "@/components/ItemFields";

interface AddItemModalProps {
  /** `goal` est défini quand l'élément est un compteur chiffré. */
  onAdd: (label: string, goal?: number) => void;
  type: "exercise" | "supplement";
}

export const AddItemModal = ({ onAdd, type }: AddItemModalProps) => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState("");
  const [counter, setCounter] = useState(false);
  const [goal, setGoal] = useState("");

  const parsedGoal = counter ? parseItemGoal(goal) : null;
  const valid = label.trim() !== "" && (!counter || parsedGoal !== null);

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) {
      setLabel("");
      setCounter(false);
      setGoal("");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    onAdd(label.trim(), parsedGoal ?? undefined);
    handleOpenChange(false);
  };

  const title = type === "exercise" ? t("item.addExercise") : t("item.addSupplement");

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="w-full h-10 border-dashed text-muted-foreground hover:text-foreground hover:border-primary/50"
        >
          <Plus className="h-4 w-4 mr-2" />
          {title}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-foreground">{title}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-5 mt-2">
          <ItemFields
            idPrefix={`add-${type}`}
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
              onClick={() => handleOpenChange(false)}
            >
              {t("common.cancel")}
            </Button>
            <Button type="submit" className="flex-1" disabled={!valid}>
              {t("common.add")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
