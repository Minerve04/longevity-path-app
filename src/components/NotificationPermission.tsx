import { useState, useEffect } from "react";
import { Bell, BellOff, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { isNative } from "@/lib/native";
import {
  isNotificationSupported,
  getNotificationPermission,
  requestNotificationPermission,
  showNotification,
} from "@/lib/notifications";
import { countsForStreak, loadHistory } from "@/lib/history";

/** Événement envoyé quand une journée est validée. */
export const DAY_VALIDATED_EVENT = "ulysse:day-validated";

/** On ne demande les notifications qu'après une première journée réussie. */
const hasSucceededOnce = (): boolean => Object.values(loadHistory()).some((entry) => countsForStreak(entry));

const NotificationPermission = () => {
  const { t } = useTranslation();
  const [permission, setPermission] = useState<string>("default");
  const [isVisible, setIsVisible] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);

  useEffect(() => {
    // Check if already dismissed
    const dismissed = localStorage.getItem("notification-prompt-dismissed");
    if (dismissed) {
      setIsDismissed(true);
      return;
    }

    if (!isNotificationSupported()) return;

    const currentPermission = getNotificationPermission();
    setPermission(currentPermission);

    // Seulement si la permission n'a jamais été demandée, et après une première journée réussie
    if (currentPermission !== "default") return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const check = () => {
      if (!hasSucceededOnce()) return;
      clearTimeout(timer);
      // Laisse d'abord passer la célébration
      timer = setTimeout(() => setIsVisible(true), 3000);
    };
    check();
    window.addEventListener(DAY_VALIDATED_EVENT, check);
    return () => {
      clearTimeout(timer);
      window.removeEventListener(DAY_VALIDATED_EVENT, check);
    };
  }, []);

  const handleEnable = async () => {
    const result = await requestNotificationPermission();
    setPermission(result);

    // Appli mobile : en cas de refus, on dit où activer les notifications
    if (isNative() && result === "denied") toast(t("reminders.deniedHelp"));
    if (result === "granted") {
      showNotification(t("notif.enabledTitle"), {
        body: t("notif.enabledText"),
      });
    }

    setIsVisible(false);
  };

  const handleDismiss = () => {
    setIsVisible(false);
    setIsDismissed(true);
    localStorage.setItem("notification-prompt-dismissed", "true");
  };

  if (!isVisible || isDismissed || permission !== "default") return null;

  return (
    <div className="fixed top-safe-4 left-4 right-4 z-50 animate-slide-up">
      <div className="max-w-md mx-auto bg-card border border-border rounded-2xl p-4 shadow-soft">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center flex-shrink-0">
            <Bell className="h-5 w-5 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-foreground">
              {t("notif.title")}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {t("notif.text")}
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            aria-label={t("common.close")}
            onClick={handleDismiss}
            className="h-8 w-8 text-muted-foreground hover:text-foreground flex-shrink-0"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
        <div className="flex gap-2 mt-3 ml-13">
          <Button
            variant="outline"
            size="sm"
            onClick={handleDismiss}
            >
            {t("notif.later")}
          </Button>
          <Button
            size="sm"
            onClick={handleEnable}
            className="gap-1.5"
          >
            <Bell className="h-3.5 w-3.5" />
            {t("notif.allow")}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default NotificationPermission;
