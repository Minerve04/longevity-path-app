// Accès aux statistiques par code, pour l'équipe d'examen des stores (qui ne peut
// ni payer ni utiliser l'essai gratuit). Seule l'empreinte du code est dans l'appli.
const REVIEW_KEY = "hero-review-access";
const REVIEW_CODE_SHA256 = "5bb6218168364a31325ee6f631a9f5e0fe0730cbd2bc19fb874e0cd7d4ddf58a";

export const hasReviewAccess = (): boolean => {
  try {
    return localStorage.getItem(REVIEW_KEY) === "1";
  } catch {
    return false;
  }
};

const sha256 = async (text: string): Promise<string> => {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
};

/** Ouvre les statistiques sur cet appareil si le code est le bon. */
export const tryReviewCode = async (code: string): Promise<boolean> => {
  const normalized = code.trim().toUpperCase().replace(/\s+/g, "");
  if (!normalized || (await sha256(normalized)) !== REVIEW_CODE_SHA256) return false;
  localStorage.setItem(REVIEW_KEY, "1");
  return true;
};
