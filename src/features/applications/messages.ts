import type { StorageError } from "./actions";
import type { AtsError } from "./ats";
import {
  COVER_LETTER_MAX,
  type ApplyError,
  type WithdrawError,
} from "./domain";

type ApplicationError =
  | ApplyError
  | WithdrawError
  | AtsError
  | StorageError
  | "contratacion_no_pendiente";

// Qué pasó y qué puede hacer la persona, sin códigos técnicos.
const MESSAGES: Readonly<Record<ApplicationError, string>> = {
  vacante_no_disponible:
    "Esta vacante ya no recibe postulaciones. Revisa otras vacantes abiertas.",
  perfil_requerido:
    "Para postular completa en tu perfil los datos personales, la formación, las competencias y la experiencia.",
  postulacion_duplicada:
    "Ya te postulaste a esta vacante. Puedes ver su estado en «Tus postulaciones».",
  consentimiento_requerido:
    "Para postular debes autorizar que la empresa vea tu perfil y hoja de vida.",
  carta_muy_larga: `La carta de presentación admite hasta ${COVER_LETTER_MAX.toLocaleString("es-EC")} caracteres. Acórtala para continuar.`,
  postulacion_no_encontrada:
    "No encontramos esta postulación. Recarga la página e intenta de nuevo.",
  postulacion_cerrada:
    "Esta postulación ya terminó, así que no se puede retirar.",
  sin_permiso:
    "Solo la empresa que publicó la vacante puede gestionar sus postulaciones.",
  transicion_invalida:
    "Esta postulación ya cambió de estado. Recarga la página para ver el estado actual.",
  motivo_requerido: "Elige el motivo del descarte; el candidato lo verá.",
  fecha_pasada: "Elige una fecha y hora futuras para la entrevista.",
  datos_entrevista: "Indica la modalidad y el lugar o enlace de la entrevista.",
  fecha_inicio_invalida:
    "La fecha de inicio no puede ser anterior a la publicación de la vacante.",
  cargo_invalido: "Escribe el cargo contratado con 5 a 100 caracteres.",
  contrato_invalido: "Elige el tipo de contrato de la lista.",
  rango_invalido: "Elige el rango de remuneración de la lista.",
  contratacion_no_pendiente: "Esta contratación ya estaba confirmada.",
  almacenamiento:
    "No se pudo guardar en este navegador. Libera espacio o desactiva el modo privado y vuelve a intentar.",
};

export function applicationMessage(error: ApplicationError): string {
  return MESSAGES[error];
}
