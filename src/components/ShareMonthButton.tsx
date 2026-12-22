import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Share2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { getCurrentStreak, getMonthDays } from "@/lib/history";
import { formatDate, weekdayInitial } from "@/lib/locale";
import { drawShareCard, shareImage } from "@/lib/shareCard";

interface ShareMonthButtonProps {
  year: number;
  month: number;
}

/** Partage une image du mois affiché, avec la série en cours. */
export const ShareMonthButton = ({ year, month }: ShareMonthButtonProps) => {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);

  const share = async () => {
    setBusy(true);
    try {
      const days = getMonthDays(year, month);
      const streak = getCurrentStreak();
      const full = days.filter((d) => d.progress >= 100).length;
      const blob = await drawShareCard(
        { year, month, progress: days.map((d) => d.progress) },
        {
          month: formatDate(new Date(year, month, 1), { month: "long", year: "numeric" }),
          headline: streak > 0 ? t("share.streak", { count: streak }) : t("share.month"),
          detail: t("share.fullDays", { count: full }),
          weekdays: [1, 2, 3, 4, 5, 6, 0].map((d) => weekdayInitial(d)),
          footer: t("share.footer"),
        },
      );
      await shareImage(blob, `ulysse-${year}-${String(month + 1).padStart(2, "0")}.png`, t("share.message"));
    } catch (error) {
      console.error("Partage impossible", error);
      toast.error(t("share.error"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button variant="outline" className="w-full" onClick={share} disabled={busy}>
      <Share2 className="h-4 w-4 mr-2" aria-hidden="true" />
      {t("share.button")}
    </Button>
  );
};
