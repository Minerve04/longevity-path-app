import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Footprints, X } from "lucide-react";
import { dismissNudgeToday, shouldShowNudge } from "@/lib/nudge";

interface NudgeBannerProps {
  /** Une séance est déjà notée aujourd'hui : le mot n'a plus lieu d'être. */
  exercisedToday: boolean;
  dayKey: string;
}

/** Petit mot sur Aujourd'hui après quelques jours sans exercice. Se ferme pour la journée. */
export const NudgeBanner = ({ exercisedToday, dayKey }: NudgeBannerProps) => {
  const { t } = useTranslation();
  const [hiddenOn, setHiddenOn] = useState<string | null>(null);
  const days = exercisedToday || hiddenOn === dayKey ? null : shouldShowNudge();
  if (days === null) return null;

  return (
    <div role="status" className="flex items-start gap-3 rounded-2xl bg-success-1 p-4">
      <Footprints className="h-5 w-5 shrink-0 text-success-5 mt-0.5" strokeWidth={1.8} aria-hidden="true" />
      <p className="flex-1 text-sm text-foreground">{t("nudge.body", { count: days })}</p>
      <button
        type="button"
        onClick={() => {
          dismissNudgeToday();
          setHiddenOn(dayKey);
        }}
        className="-m-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted-foreground"
        aria-label={t("nudge.dismiss")}
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
};
