"use client";

// Casos de uso de F3 que conectan la UI del perfil con el dominio puro y el almacenamiento simulado.

import type { Result } from "@/shared/domain/result";
import type { Id } from "@/shared/domain/types";
import type { Database } from "@/shared/storage/database";
import {
  commitDatabase,
  createMutationContext,
  getDatabase,
  type StorageError,
} from "@/shared/storage/store";
import type { FileLike } from "@/shared/validation/rules";
import {
  MAX_CERTIFICATES,
  addCertificate,
  removeCertificate,
  reviewCertificate,
  type CertificateDecision,
  type CertificateError,
} from "./certificates";
import {
  grantProfileVisibility,
  revokeProfileVisibility,
  saveProfileSection,
  type ProfileError,
  type SectionChange,
} from "./domain";
import { generateResumePdf, type ResumeError } from "./resume";

export type CandidateError = ProfileError | CertificateError | ResumeError | StorageError;

// Guarda la base que devolvió una regla pura, o devuelve el error de la regla o del navegador.
function commit<E extends string>(result: Result<Database, E>): Result<null, E | StorageError> {
  if (!result.ok) return result;
  const committed = commitDatabase(result.value);
  return committed.ok ? { ok: true, value: null } : committed;
}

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

// Solo se guardan el nombre, el tipo y el tamaño del archivo; el contenido no sale del navegador ni se guarda.
export function uploadCertificate(userId: Id, file: FileLike): Result<null, CandidateError> {
  const { name, type, size } = file;
  return commit(addCertificate(getDatabase(), { userId, file: { name, type, size } }, createMutationContext()));
}

export function deleteCertificate(userId: Id, certificateId: Id): Result<null, CandidateError> {
  return commit(removeCertificate(getDatabase(), { userId, certificateId }, createMutationContext()));
}

// La Unidad de Empleabilidad marca un certificado como verificado u observado (fase 4 del SOP).
export function resolveCertificate(
  reviewerUserId: Id,
  input: {
    readonly candidateUserId: Id;
    readonly certificateId: Id;
    readonly decision: CertificateDecision;
    readonly note: string;
  },
): Result<null, CandidateError> {
  return commit(reviewCertificate(getDatabase(), { reviewerUserId, ...input }, createMutationContext()));
}

// La hoja de vida se genera en el navegador con los datos guardados; no cambia la base.
export function createResumePdf(userId: Id): Result<Uint8Array<ArrayBuffer>, CandidateError> {
  return generateResumePdf(getDatabase(), userId, new Date());
}

// Qué pasó y qué puede hacer la persona, sin códigos técnicos.
const MESSAGES: Readonly<Record<CandidateError, string>> = {
  no_autorizada: "Tu cuenta no puede realizar esta acción. Ingresa de nuevo con tu cuenta de candidato.",
  datos_invalidos: "Hay campos por corregir en este paso. Revisa los marcados y vuelve a intentar.",
  cedula_registrada:
    "Esa cédula ya está registrada en otro perfil. Revisa el número o escribe a la Unidad de Empleabilidad.",
  perfil_inexistente: "Primero guarda tus datos personales para crear tu perfil.",
  sin_autorizacion_vigente: "Tu perfil ya no estaba visible para las empresas. Recarga la página para ver el estado actual.",
  archivo_invalido: "No se pudo subir el archivo. Sube un PDF de máximo 5 MB o una imagen JPG o PNG de máximo 2 MB.",
  limite_certificados: `Ya tienes ${MAX_CERTIFICATES} certificados, el máximo. Quita uno para subir otro.`,
  certificado_inexistente: "Ese certificado ya no está en tu perfil. Recarga la página para ver la lista actual.",
  certificado_resuelto: "Ese certificado ya se resolvió. Recarga la página para ver su estado actual.",
  observacion_invalida: "Escribe qué debe corregir la persona, entre 10 y 600 caracteres.",
  perfil_incompleto:
    "Para descargar tu hoja de vida completa tus datos personales, formación, competencias y experiencia.",
  almacenamiento:
    "No se pudo guardar en este navegador. Libera espacio o desactiva el modo privado y vuelve a intentar.",
};

export function candidateMessage(code: CandidateError): string {
  return MESSAGES[code];
}

// Los mismos errores, dichos a quien revisa los certificados en la Unidad de Empleabilidad.
const REVIEW_MESSAGES: Readonly<Partial<Record<CandidateError, string>>> = {
  no_autorizada: "Solo una cuenta activa de la Unidad de Empleabilidad puede revisar certificados. Ingresa de nuevo.",
  certificado_inexistente: "La persona quitó ese certificado de su perfil. Recarga la página para ver la lista actual.",
};

export function certificateReviewMessage(code: CandidateError): string {
  return REVIEW_MESSAGES[code] ?? MESSAGES[code];
}
