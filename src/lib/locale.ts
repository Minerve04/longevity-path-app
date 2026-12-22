// Dates, heures et nombres formatés selon la langue active.
import { getLanguage } from "@/i18n";

export const capitalizeFirst = (text: string): string =>
  text ? text.charAt(0).toLocaleUpperCase(getLanguage()) + text.slice(1) : text;

/** Date formatée dans la langue active, première lettre en majuscule. */
export const formatDate = (date: Date, options: Intl.DateTimeFormatOptions): string =>
  capitalizeFirst(new Intl.DateTimeFormat(getLanguage(), options).format(date));

export const formatNumber = (value: number): string =>
  new Intl.NumberFormat(getLanguage()).format(value);

/** Heure ronde (0–24), ex. « 14 h », « 2 PM », « 14 Uhr ». */
export const formatHour = (hour: number): string =>
  new Intl.DateTimeFormat(getLanguage(), { hour: "numeric" }).format(
    new Date(2024, 0, 1, hour % 24)
  );

/** Heure « HH:mm » enregistrée → heure affichée selon la langue. */
export const formatClock = (time: string): string => {
  const [hours, minutes] = time.split(":").map(Number);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return time;
  return new Intl.DateTimeFormat(getLanguage(), { hour: "numeric", minute: "2-digit" }).format(
    new Date(2024, 0, 1, hours, minutes)
  );
};

/** Initiale du jour de la semaine (0 = dimanche … 6 = samedi). */
export const weekdayInitial = (day: number): string =>
  new Intl.DateTimeFormat(getLanguage(), { weekday: "narrow" })
    .format(new Date(2024, 0, 7 + day)) // le 7 janvier 2024 est un dimanche
    .toLocaleUpperCase(getLanguage());
