import { useState } from "react";
import { ReviewCode } from "@/components/ReviewCode";
import { Link } from "react-router-dom";
import { ArrowLeft, Check, Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { BottomNav } from "@/components/BottomNav";
import { Button } from "@/components/ui/button";
import { usePremium } from "@/hooks/usePremium";
import { PREMIUM_FEATURES, getTermsUrl } from "@/lib/premium";
import { Period, isNativeApp } from "@/lib/purchases";

const cardClass = "bg-card border border-border rounded-2xl p-5";
const wideBtn = "w-full min-h-12 h-auto py-2.5 whitespace-normal leading-tight";

/** Écran de l'abonnement. inStatsTab : affiché à la place des statistiques, sans lien de retour. */
const Premium = ({
  inStatsTab = false,
  onReviewAccess,
}: {
  inStatsTab?: boolean;
  /** Appelé quand un code d'examen valable est saisi. */
  onReviewAccess?: () => void;
}) => {
  const { t } = useTranslation();
  const { status, isPremium, offering, errorKind, platform, purchase, restore, manage, reload } =
    usePremium();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busy, setBusy] = useState<"purchase" | "restore" | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const plans = offering?.plans ?? [];
  const selected = plans.find((plan) => plan.id === selectedId) ?? plans[0] ?? null;
  const termsUrl = getTermsUrl(platform);

  // Durées fournies par le store, mises en mots dans la langue active
  const periodLabel = (period: Period | null) =>
    period ? t(`premium.period.${period.unit}`, { count: period.count }) : "";
  const trialLabel = (trial: Period) => t(`premium.trial.${trial.unit}`, { count: trial.count });

  const handlePurchase = async () => {
    if (!selected || busy) return;
    setBusy("purchase");
    setNotice(null);
    const result = await purchase(selected);
    setBusy(null);
    // L'annulation n'est pas une erreur : aucun message.
    if (result.outcome === "pending") setNotice(t("premium.pending"));
    else if (result.outcome === "offline") setNotice(t("premium.purchaseOffline"));
    else if (result.outcome === "error") setNotice(t("premium.purchaseError"));
    else if (result.outcome === "purchased" && !result.isPremium) setNotice(t("premium.pending"));
  };

  const handleRestore = async () => {
    if (busy) return;
    setBusy("restore");
    setNotice(null);
    const result = await restore();
    setBusy(null);
    if (result.outcome === "restored") {
      setNotice(result.isPremium ? t("premium.restored") : t("premium.nothingToRestore"));
    } else {
      setNotice(result.outcome === "offline" ? t("premium.offline") : t("premium.restoreError"));
    }
  };

  const handleManage = async () => {
    setNotice(null);
    if (!(await manage())) setNotice(t("premium.manageError"));
  };

  const restoreButton = (
    <Button variant="outline" className={wideBtn} onClick={handleRestore} disabled={busy !== null}>
      {busy === "restore" && <Loader2 className="h-4 w-4 mr-2 animate-spin motion-reduce:animate-none" aria-hidden="true" />}
      {t("premium.restore")}
    </Button>
  );

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="sticky top-0 z-30 bg-background/95 backdrop-blur-xl border-b border-border px-4 pt-safe-4 pb-4">
        <div className="max-w-md mx-auto">
          {!inStatsTab && (
            <Link
              to="/settings"
              className="inline-flex items-center gap-1.5 min-h-11 text-sm font-medium text-primary hover:underline"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              {t("nav.settings")}
            </Link>
          )}
          <h1 className="font-display text-[32px] leading-tight font-medium text-foreground">
            {t(inStatsTab ? "stats.title" : "premium.title")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{t("premium.intro")}</p>
        </div>
      </header>

      <main className="max-w-md mx-auto px-4 py-6 space-y-4">
        {PREMIUM_FEATURES.length > 0 && (
          <section className={cardClass} aria-labelledby="premium-features-title">
            <h2 id="premium-features-title" className="text-[22px] leading-tight text-foreground">
              {t("premium.featuresTitle")}
            </h2>
            <ul className="mt-3 space-y-2">
              {PREMIUM_FEATURES.map((feature) => (
                <li key={feature.id} className="flex items-start gap-2 text-sm text-foreground">
                  <Check className="h-4 w-4 mt-0.5 shrink-0 text-primary" aria-hidden="true" />
                  {t(feature.textKey)}
                </li>
              ))}
            </ul>
          </section>
        )}

        {status === "unavailable" && (
          <p className={`${cardClass} text-sm text-muted-foreground`}>
            {isNativeApp() ? t("premium.noOffering") : t("premium.webOnly")}
          </p>
        )}

        {status === "loading" && (
          <p role="status" className={`${cardClass} flex items-center gap-2 text-sm text-muted-foreground`}>
            <Loader2 className="h-4 w-4 shrink-0 animate-spin motion-reduce:animate-none" aria-hidden="true" />
            {t("premium.loading")}
          </p>
        )}

        {status === "error" && (
          <section className={`${cardClass} space-y-3`}>
            <p role="alert" className="text-sm text-foreground">
              {errorKind === "offline" ? t("premium.offline") : t("premium.loadError")}
            </p>
            <Button variant="outline" className={wideBtn} onClick={reload}>
              {t("premium.retry")}
            </Button>
          </section>
        )}

        {status === "ready" && isPremium && (
          <section className={`${cardClass} space-y-3`}>
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 shrink-0 rounded-full bg-secondary flex items-center justify-center">
                <Check className="h-5 w-5 text-primary" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-[22px] leading-tight text-foreground">{t("premium.activeTitle")}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{t("premium.activeText")}</p>
              </div>
            </div>
            <Button className={wideBtn} onClick={handleManage}>
              {t("premium.manage")}
            </Button>
          </section>
        )}

        {status === "ready" && !isPremium && plans.length === 0 && (
          <p className={`${cardClass} text-sm text-muted-foreground`}>{t("premium.noOffering")}</p>
        )}

        {status === "ready" && !isPremium && plans.length > 0 && (
          <>
            <div role="radiogroup" aria-label={t("premium.plans")} className="space-y-3">
              {plans.map((plan) => {
                const active = plan.id === selected?.id;
                return (
                  <button
                    key={plan.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setSelectedId(plan.id)}
                    className={`w-full rounded-2xl border bg-card p-5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                      active ? "border-primary" : "border-border"
                    }`}
                  >
                    <span className="flex items-center justify-between gap-3">
                      <span className="min-w-0">
                        <span className="block font-display text-[26px] leading-tight font-medium text-foreground break-words">
                          {plan.priceString} {periodLabel(plan.period)}
                        </span>
                        <span className="block text-sm text-muted-foreground break-words">{plan.title}</span>
                        {plan.trial && (
                          <span className="mt-1 block text-sm font-medium text-foreground">
                            {trialLabel(plan.trial)}
                          </span>
                        )}
                      </span>
                      <span
                        aria-hidden="true"
                        className={`h-6 w-6 shrink-0 rounded-full border-2 flex items-center justify-center ${
                          active ? "border-primary bg-primary" : "border-border"
                        }`}
                      >
                        {active && <Check className="h-3.5 w-3.5 text-primary-foreground" strokeWidth={3} />}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            <Button
              className="w-full min-h-[54px] h-auto py-3 text-base whitespace-normal leading-tight"
              onClick={handlePurchase}
              disabled={busy !== null}
            >
              {busy === "purchase" && <Loader2 className="h-4 w-4 mr-2 animate-spin motion-reduce:animate-none" aria-hidden="true" />}
              {t("premium.subscribe")}
            </Button>

            {selected?.trial && (
              <p className="px-1 text-sm text-foreground">
                {t("premium.afterTrial", {
                  trial: trialLabel(selected.trial),
                  price: selected.priceString,
                  period: periodLabel(selected.period),
                })}
              </p>
            )}

            <p className="px-1 text-xs text-muted-foreground">
              {platform === "ios" ? t("premium.renewalIos") : t("premium.renewalAndroid")}
            </p>
          </>
        )}

        {notice && (
          <p role="status" className="rounded-2xl bg-secondary p-4 text-sm text-foreground">
            {notice}
          </p>
        )}

        {status === "ready" && restoreButton}

        {status !== "unavailable" && <ReviewCode onAccess={() => onReviewAccess?.()} />}

        {status !== "unavailable" && (
          <p className="flex flex-wrap gap-x-4 gap-y-1 px-1 text-sm">
            <Link to="/confidentialite" className="inline-flex items-center min-h-11 font-medium text-primary underline underline-offset-4">
              {t("settings.privacy")}
            </Link>
            {termsUrl && (
              <a
                href={termsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center min-h-11 font-medium text-primary underline underline-offset-4"
              >
                {t("premium.terms")}
              </a>
            )}
          </p>
        )}
      </main>

      <BottomNav />
    </div>
  );
};

export default Premium;
