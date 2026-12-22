import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { onReminderOpened } from "@/lib/native";
import { startNativeBackButton } from "@/lib/nativeBack";

/**
 * Appli mobile seulement : ouvre Aujourd'hui quand on touche une
 * notification et gère le bouton retour
 * d'Android. Ne fait rien sur le web.
 */
export const NativeAppBridge = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const goHome = () => navigate("/", { replace: true });
    const stopReminders = onReminderOpened(goHome);
    const stopBack = startNativeBackButton(goHome);
    return () => {
      stopReminders();
      stopBack();
    };
  }, [navigate]);

  return null;
};

export default NativeAppBridge;
