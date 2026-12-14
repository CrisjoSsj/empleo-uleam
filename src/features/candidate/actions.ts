"use client";

// Casos de uso de F3 que conectan la UI del perfil con el dominio puro y el almacenamiento simulado.

import type { Result } from "@/shared/domain/result";
import type { Id } from "@/shared/domain/types";
import {
  commitDatabase,
  createMutationContext,
  getDatabase,
  type StorageError,
} from "@/shared/storage/store";
import {
  grantProfileVisibility,
  revokeProfileVisibility,
  saveProfileSection,
  type ProfileError,
  type SectionChange,
} from "./domain";

export type CandidateError = ProfileError | StorageError;

// Guarda una sección y, si la persona marcó la casilla, registra la autorización de visibilidad en la misma escritura.
export function saveProfile(
  userId: Id,
  change: SectionChange,
  options: { readonly grantVisibility: boolean } = { grantVisibility: false },
): Result<null, CandidateError> {
  const ctx = createMutationContext();
  const saved = saveProfileSection(getDatabase(), userId, change, ctx);
  if (!saved.ok) return saved;
  const next = options.grantVisibility ? grantProfileVisibility(saved.value, userId, ctx) : saved;
  if (!next.ok) return next;
  const committed = commitDatabase(next.value);
  return committed.ok ? { ok: true, value: null } : committed;
}

export function withdrawProfileVisibility(userId: Id): Result<null, CandidateError> {
  const result = revokeProfileVisibility(getDatabase(), userId, createMutationContext());
  if (!result.ok) return result;
  const committed = commitDatabase(result.value);
  return committed.ok ? { ok: true, value: null } : committed;
}

// Qué pasó y qué puede hacer la persona, sin códigos técnicos.
const MESSAGES: Readonly<Record<CandidateError, string>> = {
  no_autorizada: "Tu cuenta no puede realizar esta acción. Ingresa de nuevo con tu cuenta de candidato.",
  datos_invalidos: "Hay campos por corregir en este paso. Revisa los marcados y vuelve a intentar.",
  cedula_registrada:
    "Esa cédula ya está registrada en otro perfil. Revisa el número o escribe a la Unidad de Empleabilidad.",
  perfil_inexistente: "Primero guarda tus datos personales para crear tu perfil.",
  sin_autorizacion_vigente: "Tu perfil ya no estaba visible para las empresas. Recarga la página para ver el estado actual.",
  almacenamiento:
    "No se pudo guardar en este navegador. Libera espacio o desactiva el modo privado y vuelve a intentar.",
};

export function candidateMessage(code: CandidateError): string {
  return MESSAGES[code];
}
