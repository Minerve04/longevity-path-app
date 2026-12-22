import { useState, useEffect } from "react";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Cure } from "@/lib/cures";
import { useTranslation } from "react-i18next";

interface AddCureModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdd: (cure: Cure) => void;
  onEdit?: (cure: Cure) => void;
  editingCure?: Cure | null;
}

export const AddCureModal = ({ open, onOpenChange, onAdd, onEdit, editingCure }: AddCureModalProps) => {
  const { t } = useTranslation();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [duration, setDuration] = useState(21);
  const [tasks, setTasks] = useState<string[]>([""]);

  const isEditing = !!editingCure;

  useEffect(() => {
    if (editingCure) {
      setName(editingCure.name);
      setDescription(editingCure.description);
      setDuration(editingCure.duration);
      setTasks(editingCure.tasks.length > 0 ? editingCure.tasks : [""]);
    } else {
      resetForm();
    }
  }, [editingCure, open]);

  const handleAddTask = () => {
    setTasks([...tasks, ""]);
  };

  const handleRemoveTask = (index: number) => {
    setTasks(tasks.filter((_, i) => i !== index));
  };

  const handleTaskChange = (index: number, value: string) => {
    const newTasks = [...tasks];
    newTasks[index] = value;
    setTasks(newTasks);
  };

  const handleSubmit = () => {
    if (!name.trim()) return;

    const validTasks = tasks.filter((t) => t.trim());
    if (validTasks.length === 0) return;

    if (isEditing && editingCure && onEdit) {
      const updatedCure: Cure = {
        ...editingCure,
        name: name.trim(),
        description: description.trim() || t("cure.defaultDescription"),
        duration,
        tasks: validTasks,
      };
      onEdit(updatedCure);
    } else {
      const newCure: Cure = {
        id: `custom-${Date.now()}`,
        name: name.trim(),
        description: description.trim() || t("cure.defaultDescription"),
        duration,
        tasks: validTasks,
        icon: "custom",
        isCustom: true,
      };
      onAdd(newCure);
    }

    resetForm();
    onOpenChange(false);
  };

  const resetForm = () => {
    setName("");
    setDescription("");
    setDuration(21);
    setTasks([""]);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-foreground">
            {isEditing ? t("cure.editTitle") : t("cure.createTitle")}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 mt-4">
          <div>
            <Label htmlFor="name" className="text-foreground">{t("common.name")}</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t("cure.namePlaceholder")}
              className="mt-1"
            />
          </div>

          <div>
            <Label htmlFor="description" className="text-foreground">{t("cure.description")}</Label>
            <Input
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t("cure.descriptionPlaceholder")}
              className="mt-1"
            />
          </div>

          <div>
            <Label htmlFor="duration" className="text-foreground">{t("cure.duration")}</Label>
            <Input
              id="duration"
              type="number"
              min={1}
              max={90}
              value={duration}
              onChange={(e) => setDuration(parseInt(e.target.value) || 21)}
              className="mt-1"
            />
          </div>

          <div>
            <Label className="text-foreground">{t("cure.tasks")}</Label>
            <div className="space-y-2 mt-1">
              {tasks.map((task, index) => (
                <div key={index} className="flex gap-2">
                  <Input
                    value={task}
                    onChange={(e) => handleTaskChange(index, e.target.value)}
                    placeholder={t("cure.taskPlaceholder", { n: index + 1 })}
                    />
                  {tasks.length > 1 && (
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={t("cure.removeTask", { n: index + 1 })}
                      onClick={() => handleRemoveTask(index)}
                      className="text-destructive hover:bg-destructive/10"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}
              <Button
                variant="outline"
                size="sm"
                onClick={handleAddTask}
                className="w-full"
              >
                <Plus className="h-4 w-4 mr-2" />
                {t("cure.addTask")}
              </Button>
            </div>
          </div>

          <Button
            onClick={handleSubmit}
            className="w-full"
            disabled={!name.trim() || tasks.filter((t) => t.trim()).length === 0}
          >
            {isEditing ? t("common.save") : t("cure.create")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
