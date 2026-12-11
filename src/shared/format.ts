// Formatos para Ecuador (es-EC): fechas dd/mm/aaaa, montos en USD, tiempos relativos.

const LOCALE = "es-EC";
const MS_PER_HOUR = 3_600_000;
const MS_PER_DAY = 24 * MS_PER_HOUR;

const DATE_FORMAT = new Intl.DateTimeFormat(LOCALE, {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});
const MONEY_FORMAT = new Intl.NumberFormat(LOCALE, {
  style: "currency",
  currency: "USD",
});
const RELATIVE_FORMAT = new Intl.RelativeTimeFormat(LOCALE, {
  numeric: "auto",
});

export function formatDate(iso: string): string {
  return DATE_FORMAT.format(new Date(iso));
}

export function formatMoney(amount: number): string {
  return MONEY_FORMAT.format(amount);
}

export function formatRelative(iso: string, now: Date = new Date()): string {
  const diff = new Date(iso).getTime() - now.getTime();
  const days = Math.round(diff / MS_PER_DAY);
  if (Math.abs(days) >= 1) return RELATIVE_FORMAT.format(days, "day");
  return RELATIVE_FORMAT.format(Math.round(diff / MS_PER_HOUR), "hour");
}

export function hoursBetween(fromIso: string, to: Date): number {
  return Math.floor((to.getTime() - new Date(fromIso).getTime()) / MS_PER_HOUR);
}
