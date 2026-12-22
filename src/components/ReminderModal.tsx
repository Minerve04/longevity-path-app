import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useTranslation } from "react-i18next";

export interface Reminder {
  id: string;
  title: string;
  time: string;
  enabled: boolean;
}

interface ReminderModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reminder?: Reminder | null;
  onSave: (reminder: Omit<Reminder, "id"> & { id?: string }) => void;
}

export const ReminderModal = ({
  open,
  onOpenChange,
  reminder,
  onSave,
}: ReminderModalProps) => {
  const { t } = useTranslation();
  const [title, setTitle] = useState("");
  const [time, setTime] = useState("08:00");

  useEffect(() => {
    if (reminder) {
      setTitle(reminder.title);
      setTime(reminder.time);
    } else {
      setTitle("");
      setTime("08:00");
    }
  }, [reminder, open]);

  const handleSave = () => {
    if (!title.trim()) return;
    onSave({
      id: reminder?.id,
      title: title.trim(),
      time,
      enabled: reminder?.enabled ?? true,
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-foreground">
            {reminder ? t("reminders.editTitle") : t("reminders.newTitle")}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="title" className="text-sm text-muted-foreground">
              {t("reminders.fieldTitle")}
            </Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t("reminders.placeholder")}
              />
          </div>
          <div className="space-y-2">
            <Label htmlFor="time" className="text-sm text-muted-foreground">
              {t("reminders.time")}
            </Label>
            <Input
              id="time"
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              />
          </div>
        </div>
        <DialogFooter className="gap-2">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            >
            {t("common.cancel")}
          </Button>
          <Button
            onClick={handleSave}
            disabled={!title.trim()}
          >
            {t("common.save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
