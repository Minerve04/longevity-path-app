/**
 * Échelle de réussite des statistiques : plus la journée est remplie, plus le vert est soutenu.
 * Les classes sont écrites en entier pour que Tailwind les trouve.
 */
export const DAY_SCALE = [
  "bg-secondary/60",
  "bg-success-1",
  "bg-success-2",
  "bg-success-3",
  "bg-success-4",
  "bg-success-5",
] as const;

/** 0 = rien de fait, 5 = journée réussie (100 %). */
export const dayLevel = (progress: number): number => {
  if (progress >= 100) return 5;
  if (progress >= 75) return 4;
  if (progress >= 50) return 3;
  if (progress >= 25) return 2;
  return progress > 0 ? 1 : 0;
};

export const dayClass = (progress: number): string => {
  const level = dayLevel(progress);
  const text =
    level === 0 ? "text-muted-foreground" : level === 5 ? "text-primary-foreground" : "text-foreground";
  return `${DAY_SCALE[level]} ${text}`;
};

/** Barres : les verts les plus pâles se confondraient avec le fond de la barre. */
export const barClass = (progress: number): string => DAY_SCALE[Math.max(dayLevel(progress), 3)];
