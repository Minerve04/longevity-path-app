import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { tryReviewCode } from "@/lib/reviewAccess";

/** Petit lien discret « J'ai un code d'accès », pour l'examen des stores. */
export const ReviewCode = ({ onAccess }: { onAccess: () => void }) => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center min-h-11 px-1 text-sm text-muted-foreground underline underline-offset-4"
      >
        {t("premium.code.link")}
      </button>
    );
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (await tryReviewCode(code)) {
      setMessage(t("premium.code.ok"));
      onAccess();
    } else {
      setMessage(t("premium.code.invalid"));
    }
  };

  return (
    <form onSubmit={submit} className="space-y-2 px-1">
      <label htmlFor="review-code" className="text-sm font-medium text-foreground">
        {t("premium.code.label")}
      </label>
      <div className="flex gap-2">
        <Input
          id="review-code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
        />
        <Button type="submit" variant="outline">
          {t("premium.code.submit")}
        </Button>
      </div>
      {message && (
        <p role="status" className="text-sm text-muted-foreground">
          {message}
        </p>
      )}
    </form>
  );
};
