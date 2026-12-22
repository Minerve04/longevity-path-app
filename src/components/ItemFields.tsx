import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const MAX_ITEM_GOAL = 100000;

/** Objectif saisi → entier valide (1 à 100 000), sinon null. */
export const parseItemGoal = (raw: string): number | null => {
  const value = Number(raw.trim());
  return Number.isInteger(value) && value >= 1 && value <= MAX_ITEM_GOAL ? value : null;
};

interface ItemFieldsProps {
  idPrefix: string;
  type: "exercise" | "supplement";
  label: string;
  onLabelChange: (label: string) => void;
  counter: boolean;
  onCounterChange: (counter: boolean) => void;
  goal: string;
  onGoalChange: (goal: string) => void;
}

/** Champs communs à l'ajout et à la modification d'un élément personnalisé. */
export const ItemFields = ({
  idPrefix,
  type,
  label,
  onLabelChange,
  counter,
  onCounterChange,
  goal,
  onGoalChange,
}: ItemFieldsProps) => {
  const goalInvalid = counter && goal.trim() !== "" && parseItemGoal(goal) === null;
  const modes: { value: boolean; text: string }[] = [
    { value: false, text: "Case à cocher" },
    { value: true, text: "Compteur" },
  ];

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor={`${idPrefix}-label`} className="text-sm text-muted-foreground">
          Nom
        </Label>
        <Input
          id={`${idPrefix}-label`}
          value={label}
          maxLength={40}
          onChange={(e) => onLabelChange(e.target.value)}
          placeholder={
            type === "exercise" ? "Ex : Tractions, Gainage…" : "Ex : Vitamine D, Verres d'eau…"
          }
          autoFocus
        />
      </div>

      <div className="space-y-2">
        <span id={`${idPrefix}-mode`} className="block text-sm text-muted-foreground">
          Suivi
        </span>
        <div
          role="radiogroup"
          aria-labelledby={`${idPrefix}-mode`}
          className="grid grid-cols-2 gap-1 rounded-full bg-secondary p-1"
        >
          {modes.map((mode) => (
            <button
              key={mode.text}
              type="button"
              role="radio"
              aria-checked={counter === mode.value}
              onClick={() => onCounterChange(mode.value)}
              className={`h-11 rounded-full text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                counter === mode.value
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground"
              }`}
            >
              {mode.text}
            </button>
          ))}
        </div>
      </div>

      {counter && (
        <div className="space-y-2">
          <Label htmlFor={`${idPrefix}-goal`} className="text-sm text-muted-foreground">
            Objectif par jour
          </Label>
          <Input
            id={`${idPrefix}-goal`}
            type="number"
            inputMode="numeric"
            min={1}
            max={MAX_ITEM_GOAL}
            step={1}
            value={goal}
            onChange={(e) => onGoalChange(e.target.value)}
            placeholder="Ex : 50"
            aria-invalid={goalInvalid}
            aria-describedby={`${idPrefix}-goal-help`}
          />
          <p id={`${idPrefix}-goal-help`} className="text-xs text-muted-foreground">
            {goalInvalid
              ? "Indique un nombre entier entre 1 et 100 000."
              : "Il compte dans ta journée au prorata de l'objectif."}
          </p>
        </div>
      )}
    </div>
  );
};
