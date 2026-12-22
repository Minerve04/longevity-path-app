import { useState, useEffect } from "react";
import { Bell, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useTranslation } from "react-i18next";
import {
  isReminderNotificationSupported,
  getReminderPermission,
  requestReminderPermission,
  showNotification,
} from "@/lib/notifications";
import { isNativeReminders } from "@/lib/nativeReminders";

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

    if (!isReminderNotificationSupported()) return;

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    void getReminderPermission().then((currentPermission) => {
      if (cancelled) return;
      setPermission(currentPermission);
      // Only show banner if permission is default (not yet asked)
      if (currentPermission === "default") {
        // Delay showing to not overwhelm user on first visit
        timer = setTimeout(() => setIsVisible(true), 3000);
      }
    });
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, []);

  const handleEnable = async () => {
    const result = await requestReminderPermission();
    setPermission(result);

    if (isNativeReminders()) {
      // Appli mobile : pas de notification de test ; en cas de refus, on dit où l'activer
      if (result === "denied") toast(t("reminders.deniedHelp"));
    } else if (result === "granted") {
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
    <div className="fixed top-4 left-4 right-4 z-50 animate-slide-up">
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
