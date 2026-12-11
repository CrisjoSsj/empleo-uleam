import type { StorageError } from "./actions";
import {
  COVER_LETTER_MAX,
  type ApplyError,
  type WithdrawError,
} from "./domain";

// Qué pasó y qué puede hacer la persona, sin códigos técnicos.
const MESSAGES: Readonly<
  Record<ApplyError | WithdrawError | StorageError, string>
> = {
  vacante_no_disponible:
    "Esta vacante ya no recibe postulaciones. Revisa otras vacantes abiertas.",
  perfil_requerido: "Completa tu perfil de candidato antes de postular.",
  postulacion_duplicada:
    "Ya te postulaste a esta vacante. Puedes ver su estado en «Tus postulaciones».",
  consentimiento_requerido:
    "Para postular debes autorizar que la empresa vea tu perfil y hoja de vida.",
  carta_muy_larga: `La carta de presentación admite hasta ${COVER_LETTER_MAX.toLocaleString("es-EC")} caracteres. Acórtala para continuar.`,
  postulacion_no_encontrada:
    "No encontramos esta postulación. Recarga la página e intenta de nuevo.",
  postulacion_cerrada:
    "Esta postulación ya terminó, así que no se puede retirar.",
  almacenamiento:
    "No se pudo guardar en este navegador. Libera espacio o desactiva el modo privado y vuelve a intentar.",
};

export function applicationMessage(
  error: ApplyError | WithdrawError | StorageError,
): string {
  return MESSAGES[error];
}
