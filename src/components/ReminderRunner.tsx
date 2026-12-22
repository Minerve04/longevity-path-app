import { useEffect } from "react";
import { toast } from "sonner";
import { Bell } from "lucide-react";
import {
  ensureDefaultReminders,
  getDueReminders,
  isReminderTaskDone,
  markFiredToday,
  reminderTitle,
} from "@/lib/reminders";
import i18n from "@/i18n";
import { formatClock } from "@/lib/locale";
import { getNotificationPermission, showNotification } from "@/lib/notifications";
import { haptic } from "@/lib/haptics";
import { getNativePermission, isNativeReminders } from "@/lib/nativeReminders";

/**
 * Vérifie régulièrement les rappels dus.
 * Web : notification système si la permission est accordée, sinon rappel visuel (toast).
 * Appli mobile : le téléphone affiche lui-même la notification programmée
 * (nativeReminders.ts) ; ici on n'envoie donc aucune notification, et le rappel
 * visuel ne sert que si les notifications du téléphone sont refusées.
 */
export const ReminderRunner = () => {
  useEffect(() => {
    const check = () => {
      let due: ReturnType<typeof getDueReminders> = [];
      try {
        due = getDueReminders();
      } catch {
        return;
      }
      due.forEach((reminder) => {
        markFiredToday(reminder.id);
        // Déjà fait aujourd'hui : pas de rappel
        if (isReminderTaskDone(reminder)) return;
        haptic("medium");
        const title = reminderTitle(reminder);
        const showToast = () =>
          toast(title, {
            description: i18n.t("reminders.toastAt", { time: formatClock(reminder.time) }),
            icon: <Bell className="h-4 w-4 text-primary" />,
          });

        if (isNativeReminders()) {
          void getNativePermission().then((permission) => {
            if (permission !== "granted") showToast();
          });
          return;
        }

        let shown = false;
        try {
          if (getNotificationPermission() === "granted") {
            showNotification(i18n.t("reminders.notifTitle"), {
              body: title,
              tag: `reminder-${reminder.id}`,
            });
            shown = true;
          }
        } catch {
          shown = false;
        }

        if (!shown || document.visibilityState === "visible") {
          showToast();
        }
      });
    };

    ensureDefaultReminders();
    check();
    const interval = setInterval(check, 30000);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);

  return null;
};

export default ReminderRunner;
