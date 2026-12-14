"use client";

// Casos de uso que conectan la UI del emparejamiento con el dominio puro y el almacenamiento simulado.

import type { Result } from "@/shared/domain/result";
import type { Id } from "@/shared/domain/types";
import type { Database } from "@/shared/storage/database";
import { createMutationContext, getDatabase, StorageWriteError, updateDatabase } from "@/shared/storage/store";
import { grantMatchingConsent, revokeMatchingConsent, type MatchingConsentError } from "./domain";

export type MatchingError = MatchingConsentError | "almacenamiento";

function save(result: Result<Database, MatchingConsentError>): Result<null, MatchingError> {
  if (!result.ok) return result;
  try {
    updateDatabase(() => result.value);
    return { ok: true, value: null };
  } catch (error) {
    if (error instanceof StorageWriteError) return { ok: false, error: "almacenamiento" };
    throw error;
  }
}

export function enableMatching(userId: Id, hasConsent: boolean): Result<null, MatchingError> {
  return save(grantMatchingConsent(getDatabase(), { userId, hasConsent }, createMutationContext()));
}

export function disableMatching(userId: Id): Result<null, MatchingError> {
  return save(revokeMatchingConsent(getDatabase(), userId, createMutationContext()));
}

const MESSAGES: Readonly<Record<MatchingError, string>> = {
  consentimiento_requerido: "Para activar la comparación debes marcar esta autorización.",
  sin_permiso: "Solo una cuenta de candidato puede activar la comparación. Ingresa con el rol correcto.",
  consentimiento_no_activo: "La comparación ya estaba desactivada. Recarga la página para ver el estado actual.",
  almacenamiento:
    "No se pudo guardar en este navegador. Libera espacio o desactiva el modo privado y vuelve a intentar.",
};

export function matchingMessage(error: MatchingError): string {
  return MESSAGES[error];
}
