// Vuelta a la vacante tras completar el perfil (?volver=/vacantes/<id>).
// Solo se acepta el detalle de una vacante; cualquier otro valor se ignora para evitar redirecciones abiertas.

import type { Id } from "@/shared/domain/types";

const JOB_PATH = /^\/vacantes\/[A-Za-z0-9_-]+$/;

export const CANDIDATE_HOME = "/candidato";

export function safeJobReturnPath(value: string | null): string | null {
  return value && JOB_PATH.test(value) ? value : null;
}

// Enlace al asistente del perfil que recuerda la vacante de origen.
export function profilePathFromJob(jobId: Id): string {
  return `/candidato/perfil?volver=${encodeURIComponent(`/vacantes/${jobId}`)}`;
}
