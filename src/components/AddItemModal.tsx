import { useState } from "react";
import { Check, ChevronLeft, Plus, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  CATEGORY_ORDER,
  catalogLabel,
  findCatalogItem,
  normalize,
  searchCatalog,
  type CatalogItem,
} from "@/lib/catalog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useTranslation } from "react-i18next";
import { formatNumber } from "@/lib/locale";
import { ItemFields, parseItemGoal } from "@/components/ItemFields";

interface AddItemModalProps {
  /** `goal` est défini quand l'élément est un compteur chiffré. */
  onAdd: (label: string, goal?: number) => void;
  type: "exercise" | "supplement";
  /** Noms des éléments déjà présents, pour marquer les suggestions déjà ajoutées. */
  existing?: string[];
}

export const AddItemModal = ({ onAdd, type, existing = [] }: AddItemModalProps) => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState("");
  const [counter, setCounter] = useState(false);
  const [goal, setGoal] = useState("");
  // D'abord les suggestions ; « Créer le mien » ouvre le formulaire libre
  const [mode, setMode] = useState<"catalog" | "form">("catalog");
  const [query, setQuery] = useState("");

  const parsedGoal = counter ? parseItemGoal(goal) : null;
  const valid = label.trim() !== "" && (!counter || parsedGoal !== null);

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) {
      setLabel("");
      setCounter(false);
      setGoal("");
      setMode("catalog");
      setQuery("");
    }
  };

  const addedKeys = new Set(existing.map((label) => findCatalogItem(label)?.key).filter(Boolean));
  const results = searchCatalog(type, query);
  const exact = query.trim() !== "" && results.some((item) => normalize(catalogLabel(item.key)) === normalize(query));

  const addSuggestion = (item: CatalogItem) => {
    onAdd(catalogLabel(item.key), item.goal);
    handleOpenChange(false);
  };

  const createOwn = () => {
    setLabel(query.trim());
    setMode("form");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    onAdd(label.trim(), parsedGoal ?? undefined);
    handleOpenChange(false);
  };

  const title = type === "exercise" ? t("item.addExercise") : t("item.addSupplement");

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="w-full h-10 border-dashed text-muted-foreground hover:text-foreground hover:border-primary/50"
        >
          <Plus className="h-4 w-4 mr-2" />
          {title}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-foreground">{title}</DialogTitle>
        </DialogHeader>
        {mode === "catalog" ? (
          <div className="space-y-4 mt-2 min-h-0">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={type === "exercise" ? t("catalog.searchExercise") : t("catalog.searchSupplement")}
                aria-label={t("catalog.search")}
                className="pl-9"
              />
            </div>

            <Button type="button" variant="outline" className="w-full justify-start" onClick={createOwn}>
              <Plus className="h-4 w-4 mr-2" aria-hidden="true" />
              {query.trim() && !exact ? t("catalog.create", { label: query.trim() }) : t("catalog.createOwn")}
            </Button>

            <div className="max-h-[50vh] overflow-y-auto -mx-1 px-1 space-y-4">
              {results.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">{t("catalog.noResult")}</p>
              )}
              {CATEGORY_ORDER[type].map((category) => {
                const list = results.filter((item) => item.category === category);
                if (list.length === 0) return null;
                return (
                  <section key={category} className="space-y-1">
                    <h3 className="font-sans text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      {t(`catalog.categories.${category}`)}
                    </h3>
                    {category === "supplements" && (
                      <p className="text-xs text-muted-foreground">{t("catalog.supplementNote")}</p>
                    )}
                    <ul className="divide-y divide-border">
                      {list.map((item) => {
                        const name = catalogLabel(item.key);
                        const added = addedKeys.has(item.key);
                        return (
                          <li key={item.key}>
                            <button
                              type="button"
                              disabled={added}
                              onClick={() => addSuggestion(item)}
                              aria-label={added ? `${name}, ${t("catalog.added")}` : t("catalog.addOne", { label: name })}
                              className="flex w-full min-h-11 items-center justify-between gap-3 py-2 text-left text-sm text-foreground disabled:text-muted-foreground"
                            >
                              <span>
                                {name}
                                {item.goal && (
                                  <span className="ml-2 text-xs text-muted-foreground">
                                    {t("catalog.goal", { goal: formatNumber(item.goal) })}
                                  </span>
                                )}
                              </span>
                              {added ? (
                                <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                              ) : (
                                <Plus className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                              )}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                );
              })}
            </div>
          </div>
        ) : (
        <form onSubmit={handleSubmit} className="space-y-5 mt-2">
          <button
            type="button"
            onClick={() => setMode("catalog")}
            className="-ml-1 inline-flex min-h-11 items-center gap-1 text-sm font-medium text-primary"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            {t("catalog.back")}
          </button>
          <ItemFields
            idPrefix={`add-${type}`}
            type={type}
            label={label}
            onLabelChange={setLabel}
            counter={counter}
            onCounterChange={setCounter}
            goal={goal}
            onGoalChange={setGoal}
          />
          <div className="flex gap-3">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => handleOpenChange(false)}
            >
              {t("common.cancel")}
            </Button>
            <Button type="submit" className="flex-1" disabled={!valid}>
              {t("common.add")}
            </Button>
          </div>
        </form>
        )}
      </DialogContent>
    </Dialog>
  );
};
