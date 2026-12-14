// Certificados del perfil (F3) con verificación simulada según la fase 4 del SOP.
// El prototipo guarda solo los datos del archivo (nombre, tipo y tamaño); el contenido nunca llega a localStorage.

import { addBusinessHours } from "@/shared/domain/business-hours";
import type { Result } from "@/shared/domain/result";
import type { CandidateCertificate, CertificateStatus, Id, IsoDateTime } from "@/shared/domain/types";
import { appendAudit, type Database, type MutationContext } from "@/shared/storage/database";
import {
  validateImageFile,
  validatePdfFile,
  validateText,
  type FieldError,
  type FileLike,
} from "@/shared/validation/rules";
import { isActiveCandidate } from "./domain";

// Fase 4 del SOP: la Unidad de Empleabilidad responde en máximo 48 horas laborables desde la carga.
export const CERTIFICATE_REVIEW_HOURS = 48;
export const MAX_CERTIFICATES = 10;
// La observación le dice a la persona qué corregir: se exige un texto útil, como el motivo de la curaduría de vacantes.
export const CERTIFICATE_NOTE_LIMITS = { min: 10, max: 600 } as const;

export type CertificateDecision = Exclude<CertificateStatus, "en_verificacion">;

// Formatos admitidos: la extensión del nombre y el tipo que informa el navegador deben coincidir.
const FORMATS = [
  { mimeType: "application/pdf", extensions: [".pdf"], validate: validatePdfFile },
  { mimeType: "image/jpeg", extensions: [".jpg", ".jpeg"], validate: validateImageFile },
  { mimeType: "image/png", extensions: [".png"], validate: validateImageFile },
] as const;
type CertificateFormat = (typeof FORMATS)[number];

export type CertificateError =
  | "no_autorizada"
  | "perfil_inexistente"
  | "archivo_invalido"
  | "limite_certificados"
  | "certificado_inexistente"
  | "certificado_resuelto"
  | "observacion_invalida";

function formatByExtension(file: FileLike): CertificateFormat | undefined {
  const name = file.name.toLowerCase();
  return FORMATS.find((format) => format.extensions.some((extension) => name.endsWith(extension)));
}

// PDF de máximo 5 MB o imagen JPG/PNG de máximo 2 MB (reglas A.1); la UI muestra el mensaje junto al campo.
// La extensión decide el formato; el tipo del navegador debe coincidir con ella, salvo que llegue vacío.
// Así una imagen renombrada a .pdf no recibe el límite de 5 MB de los PDF.
export function certificateFileError(file: FileLike): FieldError {
  const format = formatByExtension(file);
  if (!format) return "Sube el certificado en PDF, JPG o PNG.";
  if (file.type !== "" && file.type !== format.mimeType) {
    return "La extensión del archivo no coincide con su formato. Guárdalo de nuevo como PDF, JPG o PNG.";
  }
  // Campos explícitos: un File del navegador expone name y size como getters, que «...file» no copia.
  return format.validate({ name: file.name, size: file.size, type: format.mimeType });
}

// Fase 4 del SOP: mientras el certificado sigue en verificación, hasta cuándo hay respuesta y si el plazo ya venció
// (nadie lo resuelve todavía en el prototipo, así que la UI debe decirlo con honestidad).
export function verificationDeadline(
  certificate: CandidateCertificate,
  now: Date,
): { readonly dueAt: IsoDateTime; readonly isOverdue: boolean } | null {
  const { status, dueAt } = certificate.verification;
  if (status !== "en_verificacion") return null;
  return { dueAt, isOverdue: now.getTime() > new Date(dueAt).getTime() };
}

// Qué corregir es obligatorio al observar; al verificar no se pide nada.
export function certificateNoteError(decision: CertificateDecision, note: string): FieldError {
  return decision === "observado" ? validateText(note, CERTIFICATE_NOTE_LIMITS) : null;
}

function updateCertificates(
  db: Database,
  userId: Id,
  change: (certificates: readonly CandidateCertificate[]) => readonly CandidateCertificate[],
  ctx: MutationContext,
): Database {
  return {
    ...db,
    candidates: db.candidates.map((item) =>
      item.userId === userId ? { ...item, certificates: change(item.certificates), updatedAt: ctx.now.toISOString() } : item,
    ),
  };
}

export function addCertificate(
  db: Database,
  input: { readonly userId: Id; readonly file: FileLike },
  ctx: MutationContext,
): Result<Database, CertificateError> {
  const { userId, file } = input;
  if (!isActiveCandidate(db, userId)) return { ok: false, error: "no_autorizada" };
  const profile = db.candidates.find((item) => item.userId === userId);
  if (!profile) return { ok: false, error: "perfil_inexistente" };
  const format = formatByExtension(file);
  if (!format || certificateFileError(file)) return { ok: false, error: "archivo_invalido" };
  if (profile.certificates.length >= MAX_CERTIFICATES) return { ok: false, error: "limite_certificados" };

  const certificate: CandidateCertificate = {
    id: ctx.newId(),
    name: file.name,
    sizeBytes: file.size,
    uploadedAt: ctx.now.toISOString(),
    mimeType: format.mimeType,
    verification: {
      status: "en_verificacion",
      dueAt: addBusinessHours(ctx.now, CERTIFICATE_REVIEW_HOURS).toISOString(),
    },
  };
  const next = updateCertificates(db, userId, (certificates) => [...certificates, certificate], ctx);
  return {
    ok: true,
    value: appendAudit(next, { actorUserId: userId, action: "certificado.subido", detail: file.name }, ctx),
  };
}

// Solo quita certificados del propio perfil; el de otra persona se trata como inexistente.
export function removeCertificate(
  db: Database,
  input: { readonly userId: Id; readonly certificateId: Id },
  ctx: MutationContext,
): Result<Database, CertificateError> {
  const { userId, certificateId } = input;
  if (!isActiveCandidate(db, userId)) return { ok: false, error: "no_autorizada" };
  const profile = db.candidates.find((item) => item.userId === userId);
  if (!profile) return { ok: false, error: "perfil_inexistente" };
  const certificate = profile.certificates.find((item) => item.id === certificateId);
  if (!certificate) return { ok: false, error: "certificado_inexistente" };

  const next = updateCertificates(db, userId, (certificates) => certificates.filter((item) => item.id !== certificateId), ctx);
  return {
    ok: true,
    value: appendAudit(next, { actorUserId: userId, action: "certificado.quitado", detail: certificate.name }, ctx),
  };
}

// La bitácora debe responder a quién se revisó y por qué: archivo, persona titular y, si se observó, el motivo.
function reviewAuditDetail(db: Database, candidateUserId: Id, fileName: string, note: string | null): string {
  const candidate = db.users.find((item) => item.id === candidateUserId);
  const owner = candidate ? `${candidate.firstNames} ${candidate.lastNames}` : candidateUserId;
  return [fileName, owner, note].filter((part): part is string => Boolean(part)).join(" · ");
}

// Fase 4 del SOP: la Unidad de Empleabilidad (administrador activo) resuelve un certificado en verificación.
export function reviewCertificate(
  db: Database,
  input: {
    readonly reviewerUserId: Id;
    readonly candidateUserId: Id;
    readonly certificateId: Id;
    readonly decision: CertificateDecision;
    readonly note: string;
  },
  ctx: MutationContext,
): Result<Database, CertificateError> {
  const { reviewerUserId, candidateUserId, certificateId, decision, note } = input;
  const reviewer = db.users.find((item) => item.id === reviewerUserId);
  if (reviewer?.role !== "admin" || reviewer.status !== "activa") return { ok: false, error: "no_autorizada" };
  const certificate = db.candidates
    .find((item) => item.userId === candidateUserId)
    ?.certificates.find((item) => item.id === certificateId);
  if (!certificate) return { ok: false, error: "certificado_inexistente" };
  if (certificate.verification.status !== "en_verificacion") return { ok: false, error: "certificado_resuelto" };
  if (certificateNoteError(decision, note)) return { ok: false, error: "observacion_invalida" };

  const { dueAt } = certificate.verification;
  const trimmedNote = note.trim();
  const verification = decision === "observado" ? { status: decision, dueAt, note: trimmedNote } : { status: decision, dueAt };
  const next = updateCertificates(
    db,
    candidateUserId,
    (certificates) => certificates.map((item) => (item.id === certificateId ? { ...item, verification } : item)),
    ctx,
  );
  return {
    ok: true,
    value: appendAudit(
      next,
      { actorUserId: reviewerUserId, action: `certificado.${decision}`, detail: reviewAuditDetail(db, candidateUserId, certificate.name, decision === "observado" ? trimmedNote : null) },
      ctx,
    ),
  };
}
