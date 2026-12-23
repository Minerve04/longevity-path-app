import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Info, Target, ChevronRight, MessageSquare } from "lucide-react";
import { BottomNav } from "@/components/BottomNav";
import { Button } from "@/components/ui/button";
import { ReminderManager } from "@/components/ReminderManager";
import { RoutineCard } from "@/components/RoutineCard";
import { GoalsEditor } from "@/components/GoalsEditor";
import { loadGoals } from "@/lib/goals";
import { BouclierSettings } from "@/components/BouclierSettings";
import { ElementsSettings } from "@/components/ElementsSettings";
import { loadElementLabels } from "@/lib/elements";
import { DataSettings } from "@/components/DataSettings";
import { HealthSettings } from "@/components/HealthSettings";
import { LanguageSettings } from "@/components/LanguageSettings";
import { PremiumLink } from "@/components/PremiumLink";
import { APP_VERSION } from "@/lib/version";
import { feedbackContext, feedbackMailto } from "@/lib/feedback";

const SettingsPage = () => {
  const [goalsEditorOpen, setGoalsEditorOpen] = useState(false);
  const [goals, setGoals] = useState(loadGoals);
  const [labels, setLabels] = useState(loadElementLabels);
  const { t, i18n } = useTranslation();

  // Les noms d'origine des éléments suivent la langue active
  useEffect(() => {
    setLabels(loadElementLabels());
  }, [i18n.language]);

  // En allemand, les noms communs gardent leur majuscule
  const inline = (label: string) =>
    i18n.language.startsWith("de") ? label : label.toLowerCase();

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-background/95 backdrop-blur-xl border-b border-border px-4 pt-safe-4 pb-4">
        <div className="max-w-md mx-auto">
          <h1 className="font-display text-[32px] leading-tight font-medium text-foreground">{t("nav.settings")}</h1>
          <p className="text-xs text-muted-foreground">{t("settings.subtitle")}</p>
        </div>
      </header>

      <main className="max-w-md mx-auto px-4 py-6 space-y-4">
        <LanguageSettings />

        {/* Objectifs */}
        <section className="bg-card border border-border rounded-2xl p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center flex-shrink-0">
                <Target className="h-5 w-5 text-primary" />
              </div>
              <div className="min-w-0">
                <h2 className="text-[22px] leading-tight text-foreground">{t("settings.goals")}</h2>
                <p className="text-xs text-muted-foreground">
                  {goals.pushups} {inline(labels.pushups)} • {goals.abs} {inline(labels.abs)} •{" "}
                  {goals.squats} {inline(labels.squats)} • {goals.bikeDuration}{" "}
                  {t("goals.minShort")} {inline(labels.bike)}
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="font-medium flex-shrink-0"
              onClick={() => setGoalsEditorOpen(true)}
            >
              {t("settings.modify")}
            </Button>
          </div>
        </section>

        <ElementsSettings onLabelsChange={setLabels} />

        <RoutineCard />

        <HealthSettings />

        <BouclierSettings />

        <ReminderManager />

        <DataSettings />

        {/* À propos */}
        <section className="bg-card border border-border rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center">
              <Info className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h2 className="text-[22px] leading-tight text-foreground">Ulysse</h2>
              <p className="text-xs text-muted-foreground">{t("settings.version", { version: APP_VERSION })}</p>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            {t("settings.disclaimer")}
          </p>
          <PremiumLink />
          <a
            href={feedbackMailto(t("settings.feedbackSubject"), t("settings.feedbackBody", feedbackContext()))}
            className="flex items-center justify-between gap-3 min-h-11 -mx-1 px-1 rounded-lg text-sm font-medium text-primary hover:underline"
          >
            <span className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {t("settings.feedback")}
                <span className="block text-xs font-normal text-muted-foreground">{t("settings.feedbackHint")}</span>
              </span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </a>
          <Link
            to="/confidentialite"
            className="flex items-center justify-between min-h-11 -mx-1 px-1 rounded-lg text-sm font-medium text-primary hover:underline"
          >
            {t("settings.privacy")}
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </section>
      </main>

      <BottomNav />

      <GoalsEditor
        open={goalsEditorOpen}
        onOpenChange={setGoalsEditorOpen}
        onSave={() => setGoals(loadGoals())}
      />
    </div>
  );
};

export default SettingsPage;
