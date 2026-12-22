import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// SDK RevenueCat simulé. `loads` compte les chargements réels du module.
const sdk = vi.hoisted(() => ({
  loads: 0,
  Purchases: {
    configure: vi.fn(),
    getCustomerInfo: vi.fn(),
    getOfferings: vi.fn(),
    purchasePackage: vi.fn(),
    restorePurchases: vi.fn(),
    addCustomerInfoUpdateListener: vi.fn(),
    removeCustomerInfoUpdateListener: vi.fn(),
    checkTrialOrIntroductoryPriceEligibility: vi.fn(),
    setAttributes: vi.fn(),
    logIn: vi.fn(),
    // Un vrai plugin Capacitor répond à TOUT nom, « then » compris : renvoyé tel quel
    // par une fonction async, il est pris pour une promesse qui n'aboutit jamais.
    then: vi.fn(),
  },
}));
const device = vi.hoisted(() => ({ native: false, platform: "web" }));

vi.mock("@revenuecat/purchases-capacitor", () => {
  sdk.loads += 1;
  return { Purchases: sdk.Purchases };
});
vi.mock("@capacitor/core", () => ({
  Capacitor: {
    isNativePlatform: () => device.native,
    getPlatform: () => device.platform,
  },
}));

const info = (active: boolean, managementURL: string | null = null) => ({
  entitlements: { active: active ? { premium: { identifier: "premium" } } : {}, all: {} },
  managementURL,
});

const pkg = (type: string, price: string, period: string, intro: unknown = null) => ({
  identifier: `$rc_${type.toLowerCase()}`,
  packageType: type,
  product: {
    identifier: `ulysse_${type.toLowerCase()}`,
    title: `Ulysse ${type}`,
    priceString: price,
    subscriptionPeriod: period,
    introPrice: intro,
  },
});

const freeWeek = { price: 0, priceString: "0", cycles: 1, period: "P1W", periodUnit: "WEEK", periodNumberOfUnits: 1 };

const onDevice = (platform: "ios" | "android" | "web") => {
  device.native = platform !== "web";
  device.platform = platform;
};

const load = () => import("@/lib/purchases");

beforeEach(() => {
  vi.resetModules();
  sdk.loads = 0;
  Object.values(sdk.Purchases).forEach((fn) => fn.mockReset());
  sdk.Purchases.configure.mockResolvedValue(undefined);
  sdk.Purchases.getCustomerInfo.mockResolvedValue({ customerInfo: info(false) });
  sdk.Purchases.addCustomerInfoUpdateListener.mockResolvedValue("listener-1");
  sdk.Purchases.removeCustomerInfoUpdateListener.mockResolvedValue({ wasRemoved: true });
  vi.stubEnv("VITE_REVENUECAT_IOS_KEY", "");
  vi.stubEnv("VITE_REVENUECAT_ANDROID_KEY", "");
  onDevice("web");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("achats indisponibles", () => {
  it("sur le web : indisponible, et le SDK n'est jamais chargé", async () => {
    vi.stubEnv("VITE_REVENUECAT_IOS_KEY", "appl_public");
    vi.stubEnv("VITE_REVENUECAT_ANDROID_KEY", "goog_public");
    const p = await load();
    expect(p.getAvailability()).toEqual({ available: false, reason: "web" });
    expect(await p.initPurchases()).toBe(false);
    expect(await p.getPremiumStatus()).toBe(false);
    expect(await p.getCurrentOffering()).toBeNull();
    expect(await p.openSubscriptionManagement()).toBe(false);
    expect(sdk.loads).toBe(0);
    expect(sdk.Purchases.configure).not.toHaveBeenCalled();
  });

  it("dans l'appli sans clé pour la plateforme : indisponible, sans erreur ni chargement", async () => {
    onDevice("ios");
    vi.stubEnv("VITE_REVENUECAT_ANDROID_KEY", "goog_public"); // clé de l'autre plateforme seulement
    const p = await load();
    expect(p.getAvailability()).toEqual({ available: false, reason: "missing-key" });
    expect(await p.initPurchases()).toBe(false);
    expect(sdk.loads).toBe(0);
  });

  it("refuse une clé secrète « sk_ »", async () => {
    onDevice("android");
    vi.stubEnv("VITE_REVENUECAT_ANDROID_KEY", "sk_secret_key");
    vi.spyOn(console, "error").mockImplementation(() => {});
    const p = await load();
    expect(p.getAvailability()).toEqual({ available: false, reason: "secret-key" });
    expect(await p.initPurchases()).toBe(false);
    expect(sdk.loads).toBe(0);
    expect(sdk.Purchases.configure).not.toHaveBeenCalled();
  });
});

describe("dans l'appli mobile avec une clé publique", () => {
  beforeEach(() => {
    onDevice("ios");
    vi.stubEnv("VITE_REVENUECAT_IOS_KEY", "appl_public");
  });

  it("configure une seule fois, en anonyme et sans envoyer d'attributs", async () => {
    const p = await load();
    expect(await p.initPurchases()).toBe(true);
    await p.getPremiumStatus();
    await p.initPurchases();
    expect(sdk.Purchases.configure).toHaveBeenCalledTimes(1);
    const config = sdk.Purchases.configure.mock.calls[0][0];
    expect(config.apiKey).toBe("appl_public");
    expect(config).not.toHaveProperty("appUserID");
    expect(sdk.Purchases.setAttributes).not.toHaveBeenCalled();
    expect(sdk.Purchases.logIn).not.toHaveBeenCalled();
  });

  it("lit le droit « premium » : actif", async () => {
    sdk.Purchases.getCustomerInfo.mockResolvedValue({ customerInfo: info(true) });
    const p = await load();
    expect(p.ENTITLEMENT_ID).toBe("premium");
    expect(await p.getPremiumStatus()).toBe(true);
  });

  it("lit le droit « premium » : inactif, même si un autre droit est actif", async () => {
    sdk.Purchases.getCustomerInfo.mockResolvedValue({
      customerInfo: { entitlements: { active: { autre: {} }, all: {} }, managementURL: null },
    });
    const p = await load();
    expect(await p.getPremiumStatus()).toBe(false);
  });

  it("prévient quand le statut change, puis arrête l'écoute", async () => {
    const p = await load();
    const seen: boolean[] = [];
    const stop = await p.onPremiumChange((value) => seen.push(value));
    const notify = sdk.Purchases.addCustomerInfoUpdateListener.mock.calls[0][0];
    notify(info(true));
    notify(info(false));
    expect(seen).toEqual([true, false]);
    stop();
    expect(sdk.Purchases.removeCustomerInfoUpdateListener).toHaveBeenCalledWith({
      listenerToRemove: "listener-1",
    });
  });

  it("présente l'offre courante avec l'annuelle en premier et les prix du store", async () => {
    sdk.Purchases.getOfferings.mockResolvedValue({
      current: {
        identifier: "default",
        availablePackages: [pkg("MONTHLY", "5,99 €", "P1M"), pkg("ANNUAL", "49,99 €", "P1Y")],
      },
    });
    const p = await load();
    const offering = await p.getCurrentOffering();
    expect(offering.plans.map((plan) => plan.packageType)).toEqual(["ANNUAL", "MONTHLY"]);
    expect(offering.plans[0].priceString).toBe("49,99 €");
    expect(offering.plans[0].period).toEqual({ unit: "year", count: 1 });
    expect(offering.plans[1].period).toEqual({ unit: "month", count: 1 });
    expect(offering.plans.every((plan) => plan.trial === null)).toBe(true);
    expect(sdk.Purchases.checkTrialOrIntroductoryPriceEligibility).not.toHaveBeenCalled();
  });

  it("n'a pas d'offre quand RevenueCat n'en fournit aucune", async () => {
    sdk.Purchases.getOfferings.mockResolvedValue({ current: null, all: {} });
    const p = await load();
    expect(await p.getCurrentOffering()).toBeNull();
  });

  it("iOS : n'annonce l'essai gratuit que si l'utilisateur y est éligible", async () => {
    sdk.Purchases.getOfferings.mockResolvedValue({
      current: { identifier: "default", availablePackages: [pkg("ANNUAL", "49,99 €", "P1Y", freeWeek)] },
    });
    sdk.Purchases.checkTrialOrIntroductoryPriceEligibility.mockResolvedValue({
      ulysse_annual: { status: 2 },
    });
    let p = await load();
    expect((await p.getCurrentOffering()).plans[0].trial).toEqual({ unit: "week", count: 1 });

    vi.resetModules();
    sdk.Purchases.checkTrialOrIntroductoryPriceEligibility.mockResolvedValue({
      ulysse_annual: { status: 1 },
    });
    p = await load();
    expect((await p.getCurrentOffering()).plans[0].trial).toBeNull();

    // Éligibilité inconnue ou vérification en échec : pas d'essai annoncé
    vi.resetModules();
    sdk.Purchases.checkTrialOrIntroductoryPriceEligibility.mockRejectedValue(new Error("x"));
    p = await load();
    expect((await p.getCurrentOffering()).plans[0].trial).toBeNull();
  });

  it("un prix de lancement payant n'est pas présenté comme un essai gratuit", async () => {
    sdk.Purchases.getOfferings.mockResolvedValue({
      current: {
        identifier: "default",
        availablePackages: [pkg("ANNUAL", "49,99 €", "P1Y", { ...freeWeek, price: 0.99 })],
      },
    });
    const p = await load();
    expect((await p.getCurrentOffering()).plans[0].trial).toBeNull();
  });

  const somePlan = async (p: Awaited<ReturnType<typeof load>>) => {
    sdk.Purchases.getOfferings.mockResolvedValue({
      current: { identifier: "default", availablePackages: [pkg("ANNUAL", "49,99 €", "P1Y")] },
    });
    return (await p.getCurrentOffering()).plans[0];
  };

  it("achat réussi : le droit devient actif", async () => {
    sdk.Purchases.purchasePackage.mockResolvedValue({
      productIdentifier: "ulysse_annual",
      customerInfo: info(true),
    });
    const p = await load();
    const plan = await somePlan(p);
    expect(await p.purchasePlan(plan)).toEqual({ outcome: "purchased", isPremium: true });
    expect(sdk.Purchases.purchasePackage).toHaveBeenCalledWith({ aPackage: plan.pkg });
  });

  it("achat annulé par l'utilisateur : ce n'est pas une erreur", async () => {
    const p = await load();
    const plan = await somePlan(p);
    sdk.Purchases.purchasePackage.mockRejectedValue({ code: "1", message: "cancelled" });
    expect(await p.purchasePlan(plan)).toEqual({ outcome: "cancelled" });
    sdk.Purchases.purchasePackage.mockRejectedValue({ code: "2", data: { userCancelled: true } });
    expect(await p.purchasePlan(plan)).toEqual({ outcome: "cancelled" });
  });

  it("achat en attente de validation", async () => {
    sdk.Purchases.purchasePackage.mockRejectedValue({ code: "20", message: "pending" });
    const p = await load();
    expect(await p.purchasePlan(await somePlan(p))).toEqual({ outcome: "pending" });
  });

  it("distingue l'absence de réseau d'une autre erreur", async () => {
    const p = await load();
    const plan = await somePlan(p);
    sdk.Purchases.purchasePackage.mockRejectedValue({ code: "10" });
    expect(await p.purchasePlan(plan)).toEqual({ outcome: "offline" });
    sdk.Purchases.purchasePackage.mockRejectedValue({ code: "35" });
    expect(await p.purchasePlan(plan)).toEqual({ outcome: "offline" });
    sdk.Purchases.purchasePackage.mockRejectedValue({ code: "2", message: "store problem" });
    expect(await p.purchasePlan(plan)).toEqual({ outcome: "error" });
  });

  it("restauration : retrouve un abonnement, ou signale qu'il n'y a rien", async () => {
    const p = await load();
    sdk.Purchases.restorePurchases.mockResolvedValue({ customerInfo: info(true) });
    expect(await p.restorePurchases()).toEqual({ outcome: "restored", isPremium: true });
    sdk.Purchases.restorePurchases.mockResolvedValue({ customerInfo: info(false) });
    expect(await p.restorePurchases()).toEqual({ outcome: "restored", isPremium: false });
    sdk.Purchases.restorePurchases.mockRejectedValue({ code: "10" });
    expect(await p.restorePurchases()).toEqual({ outcome: "offline" });
  });

  it("ouvre la gestion de l'abonnement avec l'adresse fournie par le store", async () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    sdk.Purchases.getCustomerInfo.mockResolvedValue({
      customerInfo: info(true, "https://apps.apple.com/account/subscriptions?x=1"),
    });
    const p = await load();
    await p.getPremiumStatus();
    expect(await p.openSubscriptionManagement()).toBe(true);
    expect(open).toHaveBeenCalledWith("https://apps.apple.com/account/subscriptions?x=1", "_blank");
  });
});

describe("Android", () => {
  it("utilise la clé Android et annonce l'essai gratuit du produit sans vérification iOS", async () => {
    onDevice("android");
    vi.stubEnv("VITE_REVENUECAT_IOS_KEY", "appl_public");
    vi.stubEnv("VITE_REVENUECAT_ANDROID_KEY", "goog_public");
    sdk.Purchases.getOfferings.mockResolvedValue({
      current: { identifier: "default", availablePackages: [pkg("ANNUAL", "49,99 €", "P1Y", freeWeek)] },
    });
    const p = await load();
    const offering = await p.getCurrentOffering();
    expect(sdk.Purchases.configure.mock.calls[0][0].apiKey).toBe("goog_public");
    expect(offering.plans[0].trial).toEqual({ unit: "week", count: 1 });
    expect(sdk.Purchases.checkTrialOrIntroductoryPriceEligibility).not.toHaveBeenCalled();
  });
});
