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
// Los plazos con hora (SOP) se muestran en hora de Ecuador, sin importar la zona horaria del dispositivo.
const ECUADOR_TIME_ZONE = "America/Guayaquil";
const ECUADOR_DATE_FORMAT = new Intl.DateTimeFormat(LOCALE, {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: ECUADOR_TIME_ZONE,
});
const ECUADOR_TIME_FORMAT = new Intl.DateTimeFormat(LOCALE, {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: ECUADOR_TIME_ZONE,
});
const SIZE_FORMAT = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const BYTES_PER_KB = 1024;
const BYTES_PER_MB = BYTES_PER_KB * 1024;

export function formatDate(iso: string): string {
  return DATE_FORMAT.format(new Date(iso));
}

// Día de un instante (fecha y hora ISO) en Ecuador, para que coincida con los plazos de formatDateTime en
// cualquier dispositivo. No sirve para fechas sin hora («2001-03-14»): esas se muestran con formatDate.
export function formatEcuadorDate(iso: string): string {
  return ECUADOR_DATE_FORMAT.format(new Date(iso));
}

// «22/12/2026 a las 10:00», para plazos con hora, en hora de Ecuador.
export function formatDateTime(iso: string): string {
  return `${formatEcuadorDate(iso)} a las ${ECUADOR_TIME_FORMAT.format(new Date(iso))}`;
}

// Tamaño de un archivo: «180 KB» o «1,5 MB». Redondea hacia arriba, para que un archivo que pasa
// el límite nunca se lea igual al límite («5,1 MB», no «5 MB»).
export function formatFileSize(bytes: number): string {
  if (bytes < BYTES_PER_MB) return `${SIZE_FORMAT.format(Math.ceil(bytes / BYTES_PER_KB))} KB`;
  return `${SIZE_FORMAT.format(Math.ceil((bytes / BYTES_PER_MB) * 10) / 10)} MB`;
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
