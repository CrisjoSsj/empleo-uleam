// Horas laborables para los plazos del SOP (por ejemplo, la verificación en 48 horas laborables de la fase 4).
// Jornada de lunes a viernes, de 08:00 a 16:00 en hora de Ecuador (8 horas por día), sin importar la zona
// horaria del dispositivo. Simplificación del prototipo: no descuenta feriados nacionales ni locales.

const OPENING_HOUR = 8;
const CLOSING_HOUR = 16;
const MS_PER_HOUR = 3_600_000;
const SATURDAY = 6;
const SUNDAY = 0;
// Ecuador continental está en UTC−5 todo el año (no tiene horario de verano).
const ECUADOR_OFFSET_MS = -5 * MS_PER_HOUR;

// Los cálculos usan un «reloj de pared» de Ecuador: un Date cuyos campos UTC muestran la hora de Ecuador.
function toEcuadorClock(date: Date): Date {
  return new Date(date.getTime() + ECUADOR_OFFSET_MS);
}

function fromEcuadorClock(clock: Date): Date {
  return new Date(clock.getTime() - ECUADOR_OFFSET_MS);
}

function atHour(clock: Date, hour: number, dayOffset = 0): Date {
  return new Date(Date.UTC(clock.getUTCFullYear(), clock.getUTCMonth(), clock.getUTCDate() + dayOffset, hour));
}

function isWeekend(clock: Date): boolean {
  return clock.getUTCDay() === SATURDAY || clock.getUTCDay() === SUNDAY;
}

// Primer instante laborable desde `clock`: el mismo si está dentro de la jornada, o la próxima apertura.
// Las 16:00 en punto ya cuentan como cierre.
function nextWorkingMoment(clock: Date): Date {
  let day = clock < atHour(clock, OPENING_HOUR) ? atHour(clock, OPENING_HOUR) : new Date(clock);
  if (day >= atHour(day, CLOSING_HOUR)) day = atHour(day, OPENING_HOUR, 1);
  while (isWeekend(day)) day = atHour(day, OPENING_HOUR, 1);
  return day;
}

export function addBusinessHours(start: Date, hours: number): Date {
  if (!Number.isFinite(hours) || hours < 0) {
    throw new RangeError(`Las horas laborables deben ser un número mayor o igual a 0; se recibió ${hours}.`);
  }
  let cursor = nextWorkingMoment(toEcuadorClock(start));
  let remaining = hours * MS_PER_HOUR;
  for (;;) {
    const available = atHour(cursor, CLOSING_HOUR).getTime() - cursor.getTime();
    if (remaining <= available) return fromEcuadorClock(new Date(cursor.getTime() + remaining));
    remaining -= available;
    cursor = nextWorkingMoment(atHour(cursor, CLOSING_HOUR));
  }
}
