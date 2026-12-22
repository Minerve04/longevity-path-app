import { ReactNode, useCallback, useEffect, useMemo, useState } from "react";
import { PremiumContext, PremiumContextValue, PremiumStatus } from "@/hooks/usePremium";
import {
  PremiumOffering,
  PremiumPlan,
  classifyError,
  getAvailability,
  getCurrentOffering,
  getPremiumStatus,
  getStorePlatform,
  initPurchases,
  onPremiumChange,
  openSubscriptionManagement,
  purchasePlan,
  restorePurchases,
} from "@/lib/purchases";

/** Au-delà, on affiche une erreur avec « Réessayer » plutôt qu'un chargement sans fin. */
const LOAD_TIMEOUT_MS = 20_000;

/**
 * Statut premium de l'appli. Sur le web (ou sans clé RevenueCat), le statut est
 * « unavailable » dès le départ et rien n'est chargé. isPremium n'est jamais
 * enregistré dans localStorage : le SDK gère son propre cache.
 */
export const PremiumProvider = ({ children }: { children: ReactNode }) => {
  const [available] = useState(() => getAvailability().available);
  const [platform] = useState(getStorePlatform);
  const [status, setStatus] = useState<PremiumStatus>(available ? "loading" : "unavailable");
  const [isPremium, setIsPremium] = useState(false);
  const [offering, setOffering] = useState<PremiumOffering | null>(null);
  const [errorKind, setErrorKind] = useState<"offline" | "other" | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!available) return;
    let cancelled = false;
    let stopListening: (() => void) | null = null;

    setStatus("loading");
    setErrorKind(null);
    const timeout = setTimeout(() => {
      if (cancelled) return;
      setErrorKind("other");
      setStatus((current) => (current === "loading" ? "error" : current));
    }, LOAD_TIMEOUT_MS);
    (async () => {
      try {
        if (!(await initPurchases())) {
          if (!cancelled) setStatus("unavailable");
          return;
        }
        const stop = await onPremiumChange((value) => {
          if (!cancelled) setIsPremium(value);
        });
        if (cancelled) stop();
        else stopListening = stop;

        const premium = await getPremiumStatus();
        if (!cancelled) setIsPremium(premium);
        const current = await getCurrentOffering();
        if (cancelled) return;
        setOffering(current);
        setStatus("ready");
      } catch (error) {
        if (cancelled) return;
        setErrorKind(classifyError(error) === "offline" ? "offline" : "other");
        setStatus("error");
      } finally {
        clearTimeout(timeout);
      }
    })();

    return () => {
      cancelled = true;
      clearTimeout(timeout);
      stopListening?.();
    };
  }, [available, attempt]);

  const purchase = useCallback(async (plan: PremiumPlan) => {
    const result = await purchasePlan(plan);
    if (result.outcome === "purchased") setIsPremium(result.isPremium);
    return result;
  }, []);

  const restore = useCallback(async () => {
    const result = await restorePurchases();
    if (result.outcome === "restored") setIsPremium(result.isPremium);
    return result;
  }, []);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  const value = useMemo<PremiumContextValue>(
    () => ({
      status,
      isPremium,
      offering,
      errorKind,
      platform,
      purchase,
      restore,
      manage: openSubscriptionManagement,
      reload,
    }),
    [status, isPremium, offering, errorKind, platform, purchase, restore, reload]
  );

  return <PremiumContext.Provider value={value}>{children}</PremiumContext.Provider>;
};
