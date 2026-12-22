import { useState } from "react";
import { Link } from "react-router-dom";
import { Info, Target, ChevronRight } from "lucide-react";
import { BottomNav } from "@/components/BottomNav";
import { Button } from "@/components/ui/button";
import { ReminderManager } from "@/components/ReminderManager";
import { RoutineCard } from "@/components/RoutineCard";
import { GoalsEditor } from "@/components/GoalsEditor";
import { loadGoals } from "@/lib/goals";
import { BouclierSettings } from "@/components/BouclierSettings";
import { ElementsSettings } from "@/components/ElementsSettings";
import { DataSettings } from "@/components/DataSettings";

const SettingsPage = () => {
  const [goalsEditorOpen, setGoalsEditorOpen] = useState(false);
  const [goals, setGoals] = useState(loadGoals);

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-card/90 backdrop-blur-xl border-b border-border px-4 pt-4 pb-4 shadow-soft">
        <div className="max-w-md mx-auto">
          <h1 className="text-2xl font-extrabold text-gradient-emerald">Paramètres</h1>
          <p className="text-xs font-semibold text-muted-foreground">Personnalise ton expérience</p>
        </div>
      </header>

      <main className="max-w-md mx-auto px-4 py-6 space-y-4">
        {/* Objectifs */}
        <section className="bg-card border border-border rounded-2xl shadow-soft p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                <Target className="h-5 w-5 text-primary" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-extrabold text-foreground">Objectifs</h2>
                <p className="text-xs font-semibold text-muted-foreground">
                  {goals.pushups} pompes • {goals.abs} abdos • {goals.squats} squats •{" "}
                  {goals.bikeDuration} min vélo
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="font-bold flex-shrink-0"
              onClick={() => setGoalsEditorOpen(true)}
            >
              Modifier
            </Button>
          </div>
        </section>

        <ElementsSettings />

        <RoutineCard />

        <BouclierSettings />

        <ReminderManager />

        <DataSettings />

        {/* À propos */}
        <section className="bg-card border border-border rounded-2xl shadow-soft p-4 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <Info className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-foreground">Ulysse</h2>
              <p className="text-xs font-semibold text-muted-foreground">Version 1.1.0</p>
            </div>
          </div>
          <p className="text-xs font-semibold text-muted-foreground">
            Ulysse est un outil de bien-être et ne remplace pas un avis médical.
          </p>
          <Link
            to="/confidentialite"
            className="flex items-center justify-between min-h-11 -mx-1 px-1 rounded-lg text-sm font-bold text-primary hover:underline"
          >
            Confidentialité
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
