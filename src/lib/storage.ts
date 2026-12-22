// Données de l'appli dans localStorage : effacement, export et import.
// Seules les clés de l'appli sont concernées (préfixes historiques conservés).

export const APP_KEY_PREFIXES = ["hero-", "longevity-"];
const BACKUP_APP = "ulysse";
const BACKUP_VERSION = 1;

export const isAppKey = (key: string): boolean =>
  APP_KEY_PREFIXES.some((prefix) => key.startsWith(prefix));

export const listAppKeys = (): string[] => {
  const keys: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && isAppKey(key)) keys.push(key);
  }
  return keys.sort();
};

/** Supprime uniquement les clés de l'appli. */
export const clearAppData = (): void => {
  listAppKeys().forEach((key) => localStorage.removeItem(key));
};

export interface Backup {
  app: typeof BACKUP_APP;
  version: number;
  exportedAt: string;
  data: Record<string, string>;
}

export const buildBackup = (now: Date = new Date()): Backup => {
  const data: Record<string, string> = {};
  listAppKeys().forEach((key) => {
    const value = localStorage.getItem(key);
    if (value !== null) data[key] = value;
  });
  return { app: BACKUP_APP, version: BACKUP_VERSION, exportedAt: now.toISOString(), data };
};

export type ParsedBackup = { ok: true; backup: Backup } | { ok: false; error: string };

/** Valide le contenu d'un fichier de sauvegarde. */
export const parseBackup = (text: string): ParsedBackup => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return {
      ok: false,
      error: "Ce fichier n'est pas lisible : ce n'est pas un fichier JSON valide.",
    };
  }

  const candidate = parsed as Partial<Backup> | null;
  if (
    !candidate ||
    typeof candidate !== "object" ||
    Array.isArray(candidate) ||
    candidate.app !== BACKUP_APP ||
    !candidate.data ||
    typeof candidate.data !== "object" ||
    Array.isArray(candidate.data)
  ) {
    return {
      ok: false,
      error: "Ce fichier n'est pas une sauvegarde Ulysse. Choisis un fichier créé avec « Exporter mes données ».",
    };
  }

  if (typeof candidate.version !== "number" || candidate.version > BACKUP_VERSION) {
    return {
      ok: false,
      error: "Cette sauvegarde vient d'une version plus récente d'Ulysse et ne peut pas être importée ici.",
    };
  }

  const entries = Object.entries(candidate.data);
  if (entries.length === 0) {
    return { ok: false, error: "Cette sauvegarde est vide : elle ne contient aucune donnée." };
  }
  if (entries.some(([key, value]) => !isAppKey(key) || typeof value !== "string")) {
    return {
      ok: false,
      error: "Cette sauvegarde est abîmée : elle contient des données inattendues. Rien n'a été modifié.",
    };
  }

  return {
    ok: true,
    backup: {
      app: BACKUP_APP,
      version: candidate.version,
      exportedAt: typeof candidate.exportedAt === "string" ? candidate.exportedAt : "",
      data: candidate.data as Record<string, string>,
    },
  };
};

/** Remplace les données de l'appli par celles de la sauvegarde. */
export const importBackup = (backup: Backup): void => {
  clearAppData();
  Object.entries(backup.data).forEach(([key, value]) => localStorage.setItem(key, value));
};
