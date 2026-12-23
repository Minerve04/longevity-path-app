// Abonnements App Store / Google Play via RevenueCat.
// SEUL fichier de l'appli qui parle à RevenueCat. Règles :
// - le SDK n'est chargé que dans l'appli mobile, et seulement si la clé publique
//   de la plateforme est fournie ; sinon tout répond « indisponible », sans erreur
//   ni appel réseau ;
// - l'utilisateur reste anonyme (pas d'appUserID) et AUCUNE donnée de santé ou
//   d'usage n'est envoyée à RevenueCat (pas d'attributs) ;
// - prix, devise et durée viennent toujours du store.
import { Capacitor } from "@capacitor/core";
// Version perso : RevenueCat retiré, tout est ouvert.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type CustomerInfo = any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type PurchasesPackage = any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type PurchasesPlugin = any;

/** Identifiant du droit d'accès créé dans RevenueCat. */
export const ENTITLEMENT_ID = "premium";

export type StorePlatform = "ios" | "android";
export type UnavailableReason = "web" | "missing-key" | "secret-key";

export type Availability =
  | { available: true; platform: StorePlatform; apiKey: string }
  | { available: false; reason: UnavailableReason };

export type PeriodUnit = "day" | "week" | "month" | "year";
export interface Period {
  unit: PeriodUnit;
  count: number;
}

/** Une formule de l'offre courante, telle que le store la décrit. */
export interface PremiumPlan {
  id: string;
  packageType: string;
  /** Nom du produit dans le store. */
  title: string;
  /** Prix et devise formatés par le store. */
  priceString: string;
  /** Durée de facturation fournie par le store (null si ce n'est pas un abonnement). */
  period: Period | null;
  /** Essai gratuit : seulement si le produit en contient un et si l'utilisateur y a droit. */
  trial: Period | null;
  pkg: PurchasesPackage;
}

export interface PremiumOffering {
  id: string;
  /** Formules, l'annuelle en premier. */
  plans: PremiumPlan[];
}

export type FailureKind = "cancelled" | "pending" | "offline" | "error";

export type PurchaseResult =
  | { outcome: "purchased"; isPremium: boolean }
  | { outcome: "cancelled" }
  | { outcome: "pending" }
  | { outcome: "offline" }
  | { outcome: "error" };

export type RestoreResult =
  | { outcome: "restored"; isPremium: boolean }
  | { outcome: "offline" }
  | { outcome: "error" };

/** Plateforme du store, ou null sur le web. */
export const getStorePlatform = (): StorePlatform | null => {
  if (!Capacitor.isNativePlatform()) return null;
  const platform = Capacitor.getPlatform();
  return platform === "ios" || platform === "android" ? platform : null;
};

/** Vrai dans l'appli mobile (App Store / Google Play), faux sur le web. */
export const isNativeApp = (): boolean => Capacitor.isNativePlatform();

let warnedSecretKey = false;
const PERSO: boolean = true;

/** Les achats sont-ils possibles ici ? Ne charge pas le SDK et n'appelle aucun réseau. */
export const getAvailability = (): Availability => {
  // Version perso : jamais d'achats, l'onglet Statistiques est toujours ouvert.
  if (PERSO) return { available: false, reason: "missing-key" };
  const platform = getStorePlatform();
  if (!platform) return { available: false, reason: "web" };
  const raw =
    platform === "ios"
      ? import.meta.env.VITE_REVENUECAT_IOS_KEY
      : import.meta.env.VITE_REVENUECAT_ANDROID_KEY;
  const apiKey = (raw ?? "").trim();
  if (!apiKey) return { available: false, reason: "missing-key" };
  // Une clé secrète ne doit jamais se trouver dans une appli : on la refuse.
  if (apiKey.startsWith("sk_")) {
    if (!warnedSecretKey) {
      warnedSecretKey = true;
      console.error(
        "RevenueCat : clé secrète (sk_) refusée. Utilise la clé publique de l'appli (appl_ ou goog_)."
      );
    }
    return { available: false, reason: "secret-key" };
  }
  return { available: true, platform, apiKey };
};

/**
 * Le plugin est toujours transporté dans un objet, jamais renvoyé seul par une
 * fonction async : JavaScript appellerait Purchases.then(), que Capacitor transmet
 * au téléphone, et l'attente ne se terminerait jamais.
 */
type SdkBox = { purchases: PurchasesPlugin };

let sdkPromise: Promise<SdkBox | null> | null = null;
let lastCustomerInfo: CustomerInfo | null = null;

/** Charge et configure le SDK une seule fois. null = indisponible. */
const getSdk = (): Promise<SdkBox | null> => {
  if (!sdkPromise) {
    sdkPromise = (async () => {
      const availability = getAvailability();
      if (availability.available === false) return null;
      const Purchases = null as unknown as PurchasesPlugin;
      if (!Purchases) return null;
      // Utilisateur anonyme : pas d'appUserID. Aucun attribut n'est envoyé.
      await Purchases.configure({
        apiKey: availability.apiKey,
        diagnosticsEnabled: false,
        adTrackingEnabled: false,
      });
      return { purchases: Purchases };
    })();
    // Un échec de configuration ne doit pas bloquer une nouvelle tentative.
    sdkPromise.catch(() => {
      sdkPromise = null;
    });
  }
  return sdkPromise;
};

/** Initialisation. Renvoie false quand les achats sont indisponibles (web, clé absente ou refusée). */
export const initPurchases = async (): Promise<boolean> => (await getSdk()) !== null;

const hasEntitlement = (info: CustomerInfo | null | undefined): boolean =>
  !!info?.entitlements?.active?.[ENTITLEMENT_ID];

const remember = (info: CustomerInfo): boolean => {
  lastCustomerInfo = info;
  return hasEntitlement(info);
};

/** Statut premium lu dans customerInfo.entitlements.active. */
export const getPremiumStatus = async (): Promise<boolean> => {
  const sdk = (await getSdk())?.purchases;
  if (!sdk) return false;
  const { customerInfo } = await sdk.getCustomerInfo();
  return remember(customerInfo);
};

/** Écoute les mises à jour du statut premium. Renvoie la fonction qui arrête l'écoute. */
export const onPremiumChange = async (
  listener: (isPremium: boolean) => void
): Promise<() => void> => {
  const sdk = (await getSdk())?.purchases;
  if (!sdk) return () => {};
  const id = await sdk.addCustomerInfoUpdateListener((info) => listener(remember(info)));
  return () => {
    void sdk.removeCustomerInfoUpdateListener({ listenerToRemove: id }).catch(() => {});
  };
};

const UNITS: Record<string, PeriodUnit> = {
  D: "day",
  W: "week",
  M: "month",
  Y: "year",
  DAY: "day",
  WEEK: "week",
  MONTH: "month",
  YEAR: "year",
};

/** Durée ISO 8601 du store (« P1Y », « P1M », « P7D »…) → période. */
export const parsePeriod = (iso: string | null | undefined): Period | null => {
  const match = /^P(\d+)([DWMY])$/.exec(iso ?? "");
  if (!match) return null;
  const count = Number(match[1]);
  return count > 0 ? { unit: UNITS[match[2]], count } : null;
};

const freeTrialOf = (pkg: PurchasesPackage): Period | null => {
  const intro = pkg.product.introPrice;
  if (!intro || intro.price !== 0) return null;
  const unit = UNITS[String(intro.periodUnit).toUpperCase()];
  const count = Number(intro.periodNumberOfUnits);
  return unit && count > 0 ? { unit, count } : null;
};

// INTRO_ELIGIBILITY_STATUS_ELIGIBLE dans le SDK
const INTRO_ELIGIBLE = 2;

/** Offre courante de RevenueCat, formule annuelle en premier. null s'il n'y en a pas. */
export const getCurrentOffering = async (): Promise<PremiumOffering | null> => {
  const sdk = (await getSdk())?.purchases;
  if (!sdk) return null;
  const { current } = await sdk.getOfferings();
  if (!current || current.availablePackages.length === 0) return null;

  const trials = new Map<string, Period>();
  current.availablePackages.forEach((pkg) => {
    const trial = freeTrialOf(pkg);
    if (trial) trials.set(pkg.product.identifier, trial);
  });

  // iOS : l'essai n'est annoncé que si l'utilisateur y est éligible. Dans le doute, rien.
  if (trials.size > 0 && getStorePlatform() === "ios") {
    let eligibility: Awaited<ReturnType<PurchasesPlugin["checkTrialOrIntroductoryPriceEligibility"]>> = {};
    try {
      eligibility = await sdk.checkTrialOrIntroductoryPriceEligibility({
        productIdentifiers: [...trials.keys()],
      });
    } catch {
      eligibility = {};
    }
    [...trials.keys()].forEach((productId) => {
      if (eligibility[productId]?.status !== INTRO_ELIGIBLE) trials.delete(productId);
    });
  }

  const plans: PremiumPlan[] = current.availablePackages.map((pkg) => ({
    id: pkg.identifier,
    packageType: String(pkg.packageType),
    title: pkg.product.title,
    priceString: pkg.product.priceString,
    period: parsePeriod(pkg.product.subscriptionPeriod),
    trial: trials.get(pkg.product.identifier) ?? null,
    pkg,
  }));
  const annualFirst = (plan: PremiumPlan) => (plan.packageType === "ANNUAL" ? 0 : 1);
  plans.sort((a, b) => annualFirst(a) - annualFirst(b));

  return { id: current.identifier, plans };
};

// Codes d'erreur du SDK (PURCHASES_ERROR_CODE)
const CANCELLED = "1";
const NETWORK = "10";
const PAYMENT_PENDING = "20";
const OFFLINE = "35";

/** Annulation, achat en attente, absence de réseau ou autre erreur. */
export const classifyError = (error: unknown): FailureKind => {
  const e = (error ?? {}) as {
    code?: unknown;
    userCancelled?: unknown;
    data?: { code?: unknown; userCancelled?: unknown };
  };
  const code = String(e.code ?? e.data?.code ?? "");
  if (e.userCancelled === true || e.data?.userCancelled === true || code === CANCELLED) {
    return "cancelled";
  }
  if (code === PAYMENT_PENDING) return "pending";
  if (code === NETWORK || code === OFFLINE) return "offline";
  return "error";
};

/** Achat d'une formule. L'annulation par l'utilisateur n'est pas une erreur. */
export const purchasePlan = async (plan: PremiumPlan): Promise<PurchaseResult> => {
  try {
    const sdk = (await getSdk())?.purchases;
    if (!sdk) return { outcome: "error" };
    const { customerInfo } = await sdk.purchasePackage({ aPackage: plan.pkg });
    return { outcome: "purchased", isPremium: remember(customerInfo) };
  } catch (error) {
    return { outcome: classifyError(error) };
  }
};

/** Restauration des achats du compte App Store / Google Play. */
export const restorePurchases = async (): Promise<RestoreResult> => {
  try {
    const sdk = (await getSdk())?.purchases;
    if (!sdk) return { outcome: "error" };
    const { customerInfo } = await sdk.restorePurchases();
    return { outcome: "restored", isPremium: remember(customerInfo) };
  } catch (error) {
    return { outcome: classifyError(error) === "offline" ? "offline" : "error" };
  }
};

const STORE_SUBSCRIPTIONS_URL: Record<StorePlatform, string> = {
  ios: "https://apps.apple.com/account/subscriptions",
  android: "https://play.google.com/store/account/subscriptions",
};

/** Ouvre la gestion de l'abonnement (managementURL du store). false si rien n'a pu être ouvert. */
export const openSubscriptionManagement = async (): Promise<boolean> => {
  const platform = getStorePlatform();
  if (!platform) return false;
  let url = lastCustomerInfo?.managementURL ?? null;
  if (!url) {
    try {
      const sdk = (await getSdk())?.purchases;
      if (sdk) url = (await sdk.getCustomerInfo()).customerInfo.managementURL;
    } catch {
      url = null;
    }
  }
  window.open(url || STORE_SUBSCRIPTIONS_URL[platform], "_blank");
  return true;
};
