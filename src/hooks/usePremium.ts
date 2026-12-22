import { createContext, useContext } from "react";
import type {
  PremiumOffering,
  PremiumPlan,
  PurchaseResult,
  RestoreResult,
  StorePlatform,
} from "@/lib/purchases";

export type PremiumStatus = "unavailable" | "loading" | "ready" | "error";

export interface PremiumContextValue {
  status: PremiumStatus;
  isPremium: boolean;
  offering: PremiumOffering | null;
  /** Précise le statut « error » : absence de réseau ou autre. */
  errorKind: "offline" | "other" | null;
  /** Store de l'appli mobile, null sur le web. */
  platform: StorePlatform | null;
  purchase: (plan: PremiumPlan) => Promise<PurchaseResult>;
  restore: () => Promise<RestoreResult>;
  manage: () => Promise<boolean>;
  /** Relance le chargement après une erreur. */
  reload: () => void;
}

/** Valeur sans provider (et sur le web) : achats indisponibles, rien n'est premium. */
export const PREMIUM_UNAVAILABLE: PremiumContextValue = {
  status: "unavailable",
  isPremium: false,
  offering: null,
  errorKind: null,
  platform: null,
  purchase: async () => ({ outcome: "error" }),
  restore: async () => ({ outcome: "error" }),
  manage: async () => false,
  reload: () => {},
};

export const PremiumContext = createContext<PremiumContextValue>(PREMIUM_UNAVAILABLE);

export const usePremium = (): PremiumContextValue => useContext(PremiumContext);
