import { useEffect, useRef, useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { parseKm } from "@/lib/day";
import { formatNumber } from "@/lib/locale";

interface DistanceFieldProps {
  /** Nom de l'activité, pour les lecteurs d'écran. */
  label: string;
  /** Distance en km, 0 si non renseignée. */
  value: number;
  onChange: (km: number) => void;
}

/** Distance facultative : un lien discret, qui devient un champ quand on le touche. */
export const DistanceField = ({ label, value, onChange }: DistanceFieldProps) => {
  const { t } = useTranslation();
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) inputRef.current?.select();
  }, [editing]);

  const open = () => {
    setText(value > 0 ? formatNumber(value).replace(/[^\d.,]/g, "") : "");
    setEditing(true);
  };

  const commit = () => {
    const km = parseKm(text);
    // Saisie illisible : on garde la distance précédente
    if (km !== null && km !== value) onChange(km);
    setEditing(false);
  };

  if (!editing) {
    return (
      <button
        type="button"
        onClick={open}
        aria-label={value > 0 ? t("distance.edit", { label, value: formatNumber(value) }) : t("distance.addFor", { label })}
        className="inline-flex items-center gap-1.5 min-h-11 text-sm font-medium text-primary rounded-lg hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {value > 0 ? (
          <>
            {t("distance.value", { value: formatNumber(value) })}
            <Pencil className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
          </>
        ) : (
          <>
            <Plus className="h-4 w-4" aria-hidden="true" />
            {t("distance.add")}
          </>
        )}
      </button>
    );
  }

  return (
    <div className="flex items-center gap-2 min-h-11">
      <input
        ref={inputRef}
        autoFocus
        type="text"
        inputMode="decimal"
        enterKeyHint="done"
        maxLength={6}
        value={text}
        aria-label={t("distance.input", { label })}
        aria-invalid={parseKm(text) === null}
        onChange={(event) => setText(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur();
          if (event.key === "Escape") setEditing(false);
        }}
        className="h-10 w-24 rounded-xl border border-border bg-background px-3 text-base text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-[invalid=true]:border-destructive"
      />
      <span className="text-sm text-muted-foreground">km</span>
    </div>
  );
};
