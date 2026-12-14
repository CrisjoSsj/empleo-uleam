// Reglas de validación del Anexo A.1 del Modelo de Gestión.
// Cada función devuelve null si el valor es válido, o un mensaje en español que dice qué corregir.

import { formatFileSize } from "@/shared/format";

export type FieldError = string | null;

export interface FileLike {
  readonly name: string;
  readonly type: string;
  readonly size: number;
}

const BYTES_PER_MB = 1024 * 1024;
const MAX_PDF_MB = 5;
const MAX_IMAGE_MB = 2;
const MAX_EMAIL_LENGTH = 120;
const MIN_PASSWORD_LENGTH = 10;
const MIN_NAME_LENGTH = 2;
const MAX_NAME_LENGTH = 60;
const MIN_WORKING_AGE = 15; // Edad mínima para trabajar en Ecuador.
const MAX_PROVINCE_CODE = 24;
const ABROAD_PROVINCE_CODE = 30;
const CEDULA_COEFFICIENTS = [2, 1, 2, 1, 2, 1, 2, 1, 2] as const;
const IMAGE_TYPES = ["image/jpeg", "image/png"] as const;

const ONLY_DIGITS = /^\d+$/;
const EMAIL_PATTERN = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/;
const PERSON_NAME_PATTERN = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ' -]+$/;
const DATE_PATTERN = /^(\d{2})\/(\d{2})\/(\d{4})$/;
const AMOUNT_PATTERN = /^-?\d+(\.\d+)?$/;
const MARKUP_PATTERN = /<[^>]*>/;

function provinceError(digits: string): FieldError {
  const province = Number(digits.slice(0, 2));
  const isValidProvince =
    (province >= 1 && province <= MAX_PROVINCE_CODE) ||
    province === ABROAD_PROVINCE_CODE;
  return isValidProvince
    ? null
    : "Los dos primeros dígitos deben ser un código de provincia válido (01 a 24, o 30).";
}

function cedulaCheckDigit(digits: string): number {
  const sum = CEDULA_COEFFICIENTS.reduce((total, coefficient, index) => {
    const product = Number(digits[index]) * coefficient;
    return total + (product > 9 ? product - 9 : product);
  }, 0);
  return (10 - (sum % 10)) % 10;
}

export function validateCedula(value: string): FieldError {
  const digits = value.trim();
  if (!ONLY_DIGITS.test(digits))
    return "Escribe solo números, sin guiones ni espacios.";
  if (digits.length !== 10)
    return `La cédula debe tener 10 dígitos; escribiste ${digits.length}.`;
  const province = provinceError(digits);
  if (province) return province;
  if (Number(digits[2]) >= 6)
    return "El tercer dígito de una cédula debe ser menor que 6.";
  if (cedulaCheckDigit(digits) !== Number(digits[9])) {
    return "El dígito verificador no coincide. Revisa que la cédula esté bien escrita.";
  }
  return null;
}

export function validateRuc(value: string): FieldError {
  const digits = value.trim();
  if (!ONLY_DIGITS.test(digits))
    return "Escribe solo números, sin guiones ni espacios.";
  if (digits.length !== 13)
    return `El RUC debe tener 13 dígitos; escribiste ${digits.length}.`;
  const province = provinceError(digits);
  if (province) return province;

  const thirdDigit = Number(digits[2]);
  if (thirdDigit < 6) {
    if (validateCedula(digits.slice(0, 10))) {
      return "Los 10 primeros dígitos deben ser una cédula válida (RUC de persona natural).";
    }
    return digits.endsWith("001")
      ? null
      : "El RUC de persona natural termina en 001.";
  }
  if (thirdDigit === 9) {
    return digits.endsWith("001")
      ? null
      : "El RUC de sociedad privada termina en 001.";
  }
  if (thirdDigit === 6) {
    return digits.endsWith("0001")
      ? null
      : "El RUC de entidad pública termina en 0001.";
  }
  return "El tercer dígito del RUC debe ser 0 a 5 (persona natural), 6 (pública) o 9 (privada).";
}

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function validateEmail(value: string): FieldError {
  if (value.length > MAX_EMAIL_LENGTH) {
    return `El correo admite hasta ${MAX_EMAIL_LENGTH} caracteres; tiene ${value.length}.`;
  }
  if (value !== value.toLowerCase()) return "Escribe el correo en minúsculas.";
  if (!EMAIL_PATTERN.test(value))
    return "Escribe un correo con el formato nombre@dominio.ec.";
  return null;
}

export function validateMobile(value: string): FieldError {
  const phone = value.replace(/\s/g, "");
  if (/^\+593\d{9}$/.test(phone)) {
    return phone[4] === "9"
      ? null
      : "Después de +593 el celular debe empezar con 9.";
  }
  if (!ONLY_DIGITS.test(phone))
    return "Escribe solo números, por ejemplo 0991234567.";
  if (phone.length !== 10)
    return `El celular debe tener 10 dígitos; escribiste ${phone.length}.`;
  return phone.startsWith("09") ? null : "El celular debe empezar con 09.";
}

export function validatePassword(value: string): FieldError {
  const missing = [
    value.length < MIN_PASSWORD_LENGTH &&
      `al menos ${MIN_PASSWORD_LENGTH} caracteres`,
    !/[A-ZÁÉÍÓÚÑ]/.test(value) && "una mayúscula",
    !/[a-záéíóúñ]/.test(value) && "una minúscula",
    !/\d/.test(value) && "un número",
    !/[^A-Za-z0-9ÁÉÍÓÚÑáéíóúñ]/.test(value) &&
      "un símbolo (por ejemplo * # ! @)",
  ].filter((rule): rule is string => typeof rule === "string");
  return missing.length === 0
    ? null
    : `A la contraseña le falta: ${missing.join(", ")}.`;
}

export function validatePasswordConfirmation(
  password: string,
  confirmation: string,
): FieldError {
  return password === confirmation
    ? null
    : "Las contraseñas no coinciden. Escríbela de nuevo.";
}

export function parseDate(value: string): Date | null {
  const match = DATE_PATTERN.exec(value.trim());
  if (!match) return null;
  const [, dayText, monthText, yearText] = match;
  const day = Number(dayText);
  const month = Number(monthText);
  const year = Number(yearText);
  const date = new Date(year, month - 1, day);
  const isSameDate =
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day;
  return isSameDate ? date : null;
}

export function validateDate(value: string): FieldError {
  if (!DATE_PATTERN.test(value.trim()))
    return "Escribe la fecha como dd/mm/aaaa, por ejemplo 16/12/2026.";
  return parseDate(value)
    ? null
    : "Esa fecha no existe. Revisa el día y el mes.";
}

// Ecuador está siempre en UTC−5 (sin horario de verano).
const ECUADOR_OFFSET_MS = -5 * 60 * 60 * 1000;

// Medianoche local del día que corre en Ecuador: se compara con parseDate, que también arma fechas locales.
// Así "hoy" no cambia si el navegador está en otra zona (en Tokio ya es mañana cuando en Guayaquil es de mañana).
function startOfDay(date: Date): Date {
  const ecuador = new Date(date.getTime() + ECUADOR_OFFSET_MS);
  return new Date(
    ecuador.getUTCFullYear(),
    ecuador.getUTCMonth(),
    ecuador.getUTCDate(),
  );
}

// Fechas que ya ocurrieron (nacimiento, graduación, experiencia): hoy vale, mañana no.
// `now` llega como parámetro para que la regla sea pura y se pueda probar.
export function validatePastDate(value: string, now: Date): FieldError {
  const formatError = validateDate(value);
  if (formatError) return formatError;
  const date = parseDate(value);
  return date && date > startOfDay(now)
    ? "La fecha no puede ser posterior a hoy."
    : null;
}

export function validateBirthDate(value: string, now: Date): FieldError {
  const pastError = validatePastDate(value, now);
  if (pastError) return pastError;
  const birth = parseDate(value);
  if (!birth) return null;
  const minimumAgeDay = new Date(
    birth.getFullYear() + MIN_WORKING_AGE,
    birth.getMonth(),
    birth.getDate(),
  );
  return minimumAgeDay > startOfDay(now)
    ? `Debes tener al menos ${MIN_WORKING_AGE} años, la edad mínima para trabajar en Ecuador.`
    : null;
}

export function validateDateRange(start: string, end: string): FieldError {
  const endFormatError = validateDate(end);
  if (endFormatError) return endFormatError;
  const startDate = parseDate(start);
  const endDate = parseDate(end);
  if (!startDate || !endDate) return null;
  return endDate < startDate
    ? "La fecha de fin no puede ser anterior a la de inicio."
    : null;
}

export function validateAmount(
  value: string,
  options: { readonly min?: number; readonly minLabel?: string } = {},
): FieldError {
  const text = value.trim();
  if (!AMOUNT_PATTERN.test(text))
    return "Escribe un monto en números, por ejemplo 650.00.";
  const decimals = text.split(".")[1] ?? "";
  if (decimals.length > 2) return "El monto admite hasta 2 decimales.";
  const amount = Number(text);
  if (amount <= 0) return "El monto debe ser mayor que 0.";
  if (options.min !== undefined && amount < options.min) {
    const label = options.minLabel ?? "el mínimo";
    return `El monto no puede ser menor que ${label} (USD ${options.min.toFixed(2)}).`;
  }
  return null;
}

const EMPTY_FILE_ERROR = "El archivo está vacío. Elige otro.";

export function validatePdfFile(file: FileLike): FieldError {
  const isPdf =
    file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  if (!isPdf) return "Sube el documento en formato PDF.";
  if (file.size === 0) return EMPTY_FILE_ERROR;
  if (file.size > MAX_PDF_MB * BYTES_PER_MB) {
    return `El PDF pesa ${formatFileSize(file.size)}; el máximo es ${MAX_PDF_MB} MB.`;
  }
  return null;
}

export function validateImageFile(file: FileLike): FieldError {
  if (!(IMAGE_TYPES as readonly string[]).includes(file.type))
    return "Sube una imagen JPG o PNG.";
  if (file.size === 0) return EMPTY_FILE_ERROR;
  if (file.size > MAX_IMAGE_MB * BYTES_PER_MB) {
    return `La imagen pesa ${formatFileSize(file.size)}; el máximo es ${MAX_IMAGE_MB} MB.`;
  }
  return null;
}

export function validateHttpsUrl(value: string): FieldError {
  const text = value.trim();
  if (!text.startsWith("https://"))
    return "El enlace debe empezar con https://";
  try {
    new URL(text);
    return null;
  } catch {
    return "El enlace no es válido. Cópialo completo desde el navegador.";
  }
}

export function validateConsent(isChecked: boolean): FieldError {
  return isChecked ? null : "Para continuar debes aceptar esta autorización.";
}

export function validatePersonName(value: string): FieldError {
  const name = value.trim();
  if (name.length < MIN_NAME_LENGTH || name.length > MAX_NAME_LENGTH) {
    return `Escribe entre ${MIN_NAME_LENGTH} y ${MAX_NAME_LENGTH} caracteres.`;
  }
  return PERSON_NAME_PATTERN.test(name)
    ? null
    : "Usa solo letras, tildes, espacios, guion o apóstrofe.";
}

export function validateText(
  value: string,
  limits: { readonly min: number; readonly max: number },
): FieldError {
  const text = value.trim();
  if (MARKUP_PATTERN.test(text))
    return "El texto no puede incluir etiquetas como <script> o <b>.";
  if (text.length < limits.min) {
    return `Escribe al menos ${limits.min} caracteres; llevas ${text.length}.`;
  }
  if (text.length > limits.max) {
    return `El máximo es ${limits.max} caracteres; tienes ${text.length}.`;
  }
  return null;
}

export function validateRequired(value: string, label: string): FieldError {
  return value.trim().length > 0 ? null : `Completa ${label}.`;
}

// Anexo A: los catálogos son listas controladas; no se acepta texto libre.
export function validateChoice(
  value: string,
  options: readonly string[],
  label: string,
): FieldError {
  return options.includes(value) ? null : `Elige ${label} de la lista.`;
}

// Selección múltiple de un catálogo. Con requiredLabel exige al menos una opción.
export function validateChoices(
  values: readonly string[],
  options: readonly string[],
  requiredLabel: string | null,
): FieldError {
  if (requiredLabel && values.length === 0)
    return `Elige al menos ${requiredLabel}.`;
  if (values.some((value) => !options.includes(value)))
    return "Elige solo opciones de la lista.";
  return new Set(values).size === values.length
    ? null
    : "Cada opción se elige una sola vez.";
}
