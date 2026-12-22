import { Languages } from "lucide-react";
import { useTranslation } from "react-i18next";
import { LANGUAGES, languageOf, setLanguage } from "@/i18n";

/** « Langue » : chaque langue est écrite dans sa propre langue ; le changement est immédiat. */
export const LanguageSettings = () => {
  const { t, i18n } = useTranslation();
  const current = languageOf(i18n);

  return (
    <section
      className="bg-card border border-border rounded-2xl p-5 space-y-4"
      aria-labelledby="language-settings-title"
    >
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 shrink-0 rounded-full bg-secondary flex items-center justify-center">
          <Languages className="h-5 w-5 text-primary" />
        </div>
        <div>
          <h2 id="language-settings-title" className="text-[22px] leading-tight text-foreground">
            {t("language.title")}
          </h2>
          <p className="text-xs text-muted-foreground">{t("language.subtitle")}</p>
        </div>
      </div>

      <div
        role="radiogroup"
        aria-labelledby="language-settings-title"
        className="grid grid-cols-2 gap-2"
      >
        {LANGUAGES.map((language) => {
          const selected = language.code === current;
          return (
            <button
              key={language.code}
              type="button"
              role="radio"
              aria-checked={selected}
              lang={language.code}
              onClick={() => setLanguage(language.code)}
              className={`h-12 rounded-full border text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                selected
                  ? "bg-primary border-primary text-primary-foreground"
                  : "bg-transparent border-border text-foreground"
              }`}
            >
              {language.label}
            </button>
          );
        })}
      </div>
    </section>
  );
};
