import { useState } from "react";
import { ListChecks } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { DEFAULT_ELEMENTS, ElementId, loadHiddenElements, setElementHidden } from "@/lib/elements";

const GROUPS: { id: "sport" | "supplement"; title: string }[] = [
  { id: "sport", title: "Sport" },
  { id: "supplement", title: "Compléments" },
];

/** « Mes éléments » : afficher ou masquer les éléments proposés par défaut. */
export const ElementsSettings = () => {
  const [hidden, setHidden] = useState<ElementId[]>(loadHiddenElements);

  return (
    <section
      className="bg-card border border-border rounded-2xl shadow-soft p-4 space-y-4"
      aria-labelledby="elements-settings-title"
    >
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-sport-soft flex items-center justify-center">
          <ListChecks className="h-5 w-5 text-sport" />
        </div>
        <div>
          <h2 id="elements-settings-title" className="text-base font-extrabold text-foreground">
            Mes éléments
          </h2>
          <p className="text-xs font-semibold text-muted-foreground">
            Un élément masqué ne compte plus dans ta journée. Ton historique est conservé.
          </p>
        </div>
      </div>

      {GROUPS.map((group) => (
        <div key={group.id} className="space-y-1">
          <h3 className="text-xs font-extrabold uppercase tracking-wide text-muted-foreground">
            {group.title}
          </h3>
          <ul className="divide-y divide-border">
            {DEFAULT_ELEMENTS.filter((e) => e.group === group.id).map((element) => {
              const visible = !hidden.includes(element.id);
              return (
                <li key={element.id} className="flex items-center justify-between gap-3 min-h-11 py-1.5">
                  <label
                    htmlFor={`element-${element.id}`}
                    className={`flex-1 text-sm font-bold ${
                      visible ? "text-foreground" : "text-muted-foreground"
                    }`}
                  >
                    {element.label}
                  </label>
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
    </section>
  );
};
