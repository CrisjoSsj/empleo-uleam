// Horas laborables para los plazos del SOP (por ejemplo, la verificación en 48 horas laborables de la fase 4).
// Jornada de lunes a viernes, de 08:00 a 16:00 en hora local (8 horas por día).
// Simplificación del prototipo: no descuenta feriados nacionales ni locales.

const OPENING_HOUR = 8;
const CLOSING_HOUR = 16;
const MS_PER_HOUR = 3_600_000;
const SATURDAY = 6;
const SUNDAY = 0;

function atHour(date: Date, hour: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), hour);
}

function isWeekend(date: Date): boolean {
  return date.getDay() === SATURDAY || date.getDay() === SUNDAY;
}

// Primer instante laborable desde `date`: la misma fecha si está dentro de la jornada, o la próxima apertura.
// Las 16:00 en punto ya cuentan como cierre.
function nextWorkingMoment(date: Date): Date {
  let day = date < atHour(date, OPENING_HOUR) ? atHour(date, OPENING_HOUR) : new Date(date);
  if (day >= atHour(day, CLOSING_HOUR)) {
    day = atHour(new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1), OPENING_HOUR);
  }
  while (isWeekend(day)) {
    day = atHour(new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1), OPENING_HOUR);
  }
  return day;
}

export function addBusinessHours(start: Date, hours: number): Date {
  if (!Number.isFinite(hours) || hours < 0) {
    throw new RangeError(`Las horas laborables deben ser un número mayor o igual a 0; se recibió ${hours}.`);
  }
  let cursor = nextWorkingMoment(start);
  let remaining = hours * MS_PER_HOUR;
  for (;;) {
    const available = atHour(cursor, CLOSING_HOUR).getTime() - cursor.getTime();
    if (remaining <= available) return new Date(cursor.getTime() + remaining);
    remaining -= available;
    cursor = nextWorkingMoment(atHour(cursor, CLOSING_HOUR));
  }
}
