// Accès aux statistiques par code, pour l'équipe d'examen des stores (qui ne peut
// ni payer ni utiliser l'essai gratuit). Seule l'empreinte du code est dans l'appli.
const REVIEW_KEY = "hero-review-access";
const REVIEW_CODE_SHA256 = "d5150be32e6ca5d30dec3c14c095d265eabc57ce543c1fcf323183d9216997f4";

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

/** Vrai si le code, une fois nettoyé (espaces, minuscules), a l'empreinte attendue. */
export const matchesCode = async (code: string, expectedSha256: string): Promise<boolean> => {
  const normalized = code.trim().toUpperCase().replace(/\s+/g, "");
  return !!normalized && (await sha256(normalized)) === expectedSha256;
};

/** Ouvre les statistiques sur cet appareil si le code est le bon. Le code en clair n'est jamais dans le dépôt. */
export const tryReviewCode = async (code: string): Promise<boolean> => {
  if (!(await matchesCode(code, REVIEW_CODE_SHA256))) return false;
  localStorage.setItem(REVIEW_KEY, "1");
  return true;
};
