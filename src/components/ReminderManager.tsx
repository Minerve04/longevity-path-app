import { useState, useEffect } from "react";
import { Plus, Pencil, Trash2, Bell, BellOff } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { isNudgeEnabled, setNudgeEnabled } from "@/lib/nudge";
import { Button } from "@/components/ui/button";
import { ReminderModal } from "./ReminderModal";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Reminder,
  loadReminders,
  saveReminders as persistReminders,
  areRemindersEnabled,
  setRemindersEnabled,
  reminderTitle,
  storedReminderTitle,
} from "@/lib/reminders";
import { formatClock } from "@/lib/locale";
import { useTranslation } from "react-i18next";
import {
  getNotificationPermission,
  requestNotificationPermission,
} from "@/lib/notifications";
import { isNative, refreshPermission } from "@/lib/native";

export const ReminderManager = () => {
  const { t } = useTranslation();
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [globalEnabled, setGlobalEnabled] = useState(true);
  const [permission, setPermission] = useState<string>("default");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingReminder, setEditingReminder] = useState<Reminder | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [reminderToDelete, setReminderToDelete] = useState<Reminder | null>(null);

  useEffect(() => {
    setReminders(loadReminders());
    setGlobalEnabled(areRemindersEnabled());
    try {
      setPermission(getNotificationPermission());
    } catch {
      setPermission("denied");
    }
    if (!isNative()) return;
    // L'autorisation peut avoir changé dans les réglages du téléphone
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      void refreshPermission().then(() => setPermission(getNotificationPermission())).catch(() => undefined);
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  const askPermission = async () => {
    try {
      setPermission(await requestNotificationPermission());
    } catch {
      setPermission("denied");
    }
  };

  const saveReminders = (newReminders: Reminder[]) => {
    setReminders(newReminders);
    persistReminders(newReminders);
  };

  const handleGlobalToggle = async (checked: boolean) => {
    setGlobalEnabled(checked);
    setRemindersEnabled(checked);
    if (checked && permission === "default") await askPermission();
  };

  const handleToggle = (id: string) => {
    saveReminders(
      reminders.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r))
    );
  };

  const handleEdit = (reminder: Reminder) => {
    // Un rappel par défaut non modifié s'ouvre avec son titre dans la langue active
    setEditingReminder({ ...reminder, title: reminderTitle(reminder) });
    setModalOpen(true);
  };

  const handleDelete = (reminder: Reminder) => {
    setReminderToDelete(reminder);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (reminderToDelete) {
      saveReminders(reminders.filter((r) => r.id !== reminderToDelete.id));
    }
    setDeleteDialogOpen(false);
    setReminderToDelete(null);
  };

  const [nudgeOn, setNudgeOn] = useState(isNudgeEnabled);
  const handleNudgeToggle = (enabled: boolean) => {
    setNudgeEnabled(enabled);
    setNudgeOn(enabled);
  };

  const handleAdd = () => {
    setEditingReminder(null);
    setModalOpen(true);
  };

  const handleSave = (data: Omit<Reminder, "id"> & { id?: string }) => {
    if (data.id) {
      saveReminders(
        reminders.map((r) =>
          r.id === data.id
            ? { ...r, title: storedReminderTitle(data.id, data.title), time: data.time }
            : r
        )
      );
    } else {
      saveReminders([
        ...reminders,
        { id: Date.now().toString(), title: data.title, time: data.time, enabled: true },
      ]);
    }
  };

  const sortedReminders = [...reminders].sort((a, b) => a.time.localeCompare(b.time));

  return (
    <section className="space-y-3">
      <div className="bg-card border border-border rounded-2xl p-5 flex items-center justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-10 h-10 shrink-0 rounded-full flex items-center justify-center ${
              globalEnabled ? "bg-secondary" : "bg-muted"
            }`}
          >
            {globalEnabled ? (
              <Bell className="h-5 w-5 text-primary" />
            ) : (
              <BellOff className="h-5 w-5 text-muted-foreground" />
            )}
          </div>
          <div>
            <h2 className="text-[22px] leading-tight text-foreground">{t("reminders.title")}</h2>
            <p className="text-xs text-muted-foreground">
              {permission === "granted"
                ? t("reminders.system")
                : t("reminders.inApp")}
            </p>
          </div>
        </div>
        <Switch
          checked={globalEnabled}
          onCheckedChange={handleGlobalToggle}
          aria-label={t("reminders.enable")}
        />
      </div>

      {isNative() && globalEnabled && permission === "denied" && (
        <p role="status" className="text-sm text-muted-foreground px-1">
          {t("reminders.deniedHelp")}
        </p>
      )}
      {isNative() && globalEnabled && permission === "default" && (
        <Button variant="outline" className="w-full" onClick={askPermission}>
          <Bell className="h-4 w-4 mr-1.5" />
          {t("notif.title")}
        </Button>
      )}

      <div className="bg-card border border-border rounded-2xl overflow-hidden divide-y divide-border">
        {sortedReminders.length === 0 ? (
          <div className="p-6 text-center text-muted-foreground text-sm">
            {t("reminders.empty")}
          </div>
        ) : (
          sortedReminders.map((reminder) => (
            <div key={reminder.id} className="p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <div
                  className={`w-10 h-10 shrink-0 rounded-full flex items-center justify-center ${
                    reminder.enabled && globalEnabled ? "bg-secondary" : "bg-secondary"
                  }`}
                >
                  <Bell
                    className={`h-5 w-5 ${
                      reminder.enabled && globalEnabled
                        ? "text-primary"
                        : "text-muted-foreground"
                    }`}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p
                    className={`text-sm font-medium ${
                      reminder.enabled ? "text-foreground" : "text-muted-foreground"
                    }`}
                  >
                    {formatClock(reminder.time)}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">{reminderTitle(reminder)}</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Switch
                  checked={reminder.enabled}
                  disabled={!globalEnabled}
                  aria-label={t("reminders.enableOne", { title: reminderTitle(reminder) })}
                  onCheckedChange={() => handleToggle(reminder.id)}
                />
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={t("reminders.editOne", { title: reminderTitle(reminder) })}
                  className="h-8 w-8 text-muted-foreground hover:text-foreground"
                  onClick={() => handleEdit(reminder)}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={t("reminders.deleteOne", { title: reminderTitle(reminder) })}
                  className="h-8 w-8 text-muted-foreground hover:text-destructive"
                  onClick={() => handleDelete(reminder)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))
        )}
      </div>

      <Button variant="outline" className="w-full" onClick={handleAdd}>
        <Plus className="h-4 w-4 mr-1.5" />
        {t("reminders.add")}
      </Button>

      <div className="bg-card border border-border rounded-2xl p-4 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-foreground">{t("nudge.setting")}</p>
          <p className="text-xs text-muted-foreground">{t("nudge.settingHint")}</p>
        </div>
        <Switch checked={nudgeOn} onCheckedChange={handleNudgeToggle} aria-label={t("nudge.setting")} />
      </div>

      <ReminderModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        reminder={editingReminder}
        onSave={handleSave}
      />

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("reminders.deleteTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("reminders.deleteText", {
                title: reminderToDelete ? reminderTitle(reminderToDelete) : "",
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>{t("common.delete")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
};
