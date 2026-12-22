import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { startNativeReminders } from "@/lib/nativeReminders";
import { startNativeBackButton } from "@/lib/nativeBack";

/**
 * Appli mobile seulement : programme les rappels du téléphone, ouvre
 * Aujourd'hui quand on touche une notification, et gère le bouton retour
 * d'Android. Ne fait rien sur le web.
 */
export const NativeAppBridge = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const goHome = () => navigate("/", { replace: true });
    const stopReminders = startNativeReminders(goHome);
    const stopBack = startNativeBackButton(goHome);
    return () => {
      stopReminders();
      stopBack();
    };
  }, [navigate]);

  return null;
};

export default NativeAppBridge;
