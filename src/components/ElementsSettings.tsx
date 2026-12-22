import { useState } from "react";
import { ListChecks, Pencil } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DEFAULT_ELEMENTS,
  DefaultElement,
  defaultElementLabel,
  ElementId,
  ElementLabels,
  MAX_LABEL_LENGTH,
  loadElementLabels,
  loadHiddenElements,
  setElementHidden,
  setElementLabel,
} from "@/lib/elements";

const GROUPS: { id: "sport" | "supplement"; title: string }[] = [
  { id: "sport", title: "Sport" },
  { id: "supplement", title: "Compléments" },
];

interface ElementsSettingsProps {
  /** Appelé après un renommage, pour rafraîchir le reste de l'écran. */
  onLabelsChange?: (labels: ElementLabels) => void;
}

/** « Mes éléments » : renommer, afficher ou masquer les éléments proposés par défaut. */
export const ElementsSettings = ({ onLabelsChange }: ElementsSettingsProps) => {
  const [hidden, setHidden] = useState<ElementId[]>(loadHiddenElements);
  const [labels, setLabels] = useState<ElementLabels>(loadElementLabels);
  const [editing, setEditing] = useState<DefaultElement | null>(null);
  const [draft, setDraft] = useState("");

  const openEditor = (element: DefaultElement) => {
    setDraft(labels[element.id]);
    setEditing(element);
  };

  const saveLabel = (label: string) => {
    if (!editing) return;
    const next = setElementLabel(editing.id, label);
    setLabels(next);
    onLabelsChange?.(next);
    setEditing(null);
  };

  return (
    <section
      className="bg-card border border-border rounded-2xl p-5 space-y-4"
      aria-labelledby="elements-settings-title"
    >
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center flex-shrink-0">
          <ListChecks className="h-5 w-5 text-primary" />
        </div>
        <div>
          <h2 id="elements-settings-title" className="text-[22px] leading-tight text-foreground">
            Mes éléments
          </h2>
          <p className="text-xs text-muted-foreground">
            Renomme-les ou masque-les. Un élément masqué ne compte plus dans ta journée. Ton
            historique est conservé.
          </p>
        </div>
      </div>

      {GROUPS.map((group) => (
        <div key={group.id} className="space-y-1">
          <h3 className="font-sans text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
            {group.title}
          </h3>
          <ul className="divide-y divide-border">
            {DEFAULT_ELEMENTS.filter((e) => e.group === group.id).map((element) => {
              const visible = !hidden.includes(element.id);
              const label = labels[element.id];
              return (
                <li key={element.id} className="flex items-center gap-2 min-h-11 py-1.5">
                  <label
                    htmlFor={`element-${element.id}`}
                    className={`flex-1 min-w-0 break-words text-sm font-medium ${
                      visible ? "text-foreground" : "text-muted-foreground"
                    }`}
                  >
                    {label}
                  </label>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Renommer ${label}`}
                    className="h-11 w-11 flex-shrink-0 text-muted-foreground hover:text-foreground"
                    onClick={() => openEditor(element)}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Switch
                    id={`element-${element.id}`}
                    checked={visible}
                    onCheckedChange={(checked) => setHidden(setElementHidden(element.id, !checked))}
                  />
                </li>
              );
            })}
          </ul>
        </div>
      ))}

      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-foreground">Renommer l'élément</DialogTitle>
            <DialogDescription>
              Seul le nom change : ton historique et tes statistiques restent les mêmes.
            </DialogDescription>
          </DialogHeader>
          {editing && (
            <form
              className="space-y-5"
              onSubmit={(e) => {
                e.preventDefault();
                if (draft.trim()) saveLabel(draft);
              }}
            >
              <div className="space-y-2">
                <Label htmlFor="element-rename" className="text-sm text-muted-foreground">
                  Nom
                </Label>
                <Input
                  id="element-rename"
                  value={draft}
                  maxLength={MAX_LABEL_LENGTH}
                  onChange={(e) => setDraft(e.target.value)}
                  autoFocus
                />
                {labels[editing.id] !== defaultElementLabel(editing.id) && (
                  <button
                    type="button"
                    onClick={() => saveLabel("")}
                    className="min-h-11 text-sm font-medium text-foreground underline underline-offset-4"
                  >
                    Revenir à « {defaultElementLabel(editing.id)} »
                  </button>
                )}
              </div>
              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={() => setEditing(null)}
                >
                  Annuler
                </Button>
                <Button type="submit" className="flex-1" disabled={!draft.trim()}>
                  Enregistrer
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
};
