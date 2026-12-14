// Reglas de postulación (A.6) y retiro (A.7) como funciones puras sobre la base simulada.

import type { Result } from "@/shared/domain/result";
import type {
  Application,
  ApplicationEvent,
  ApplicationStatus,
  Id,
} from "@/shared/domain/types";
import { isApplicationClosed } from "@/shared/domain/workflows";
import {
  appendAudit,
  type Database,
  type MutationContext,
} from "@/shared/storage/database";
import { missingApplicationSections } from "@/features/candidate/domain";
import { isJobOpen } from "@/features/jobs/labels";

export const COVER_LETTER_MAX = 1500;

export interface ApplyInput {
  readonly jobId: Id;
  readonly candidateUserId: Id;
  readonly coverLetter: string;
  readonly hasConsent: boolean;
}

export type ApplyError =
  | "vacante_no_disponible"
  | "perfil_requerido"
  | "postulacion_duplicada"
  | "consentimiento_requerido"
  | "carta_muy_larga";

export type WithdrawError = "postulacion_no_encontrada" | "postulacion_cerrada";

// La postulación más reciente del candidato a esa vacante (puede haber una retirada antes).
export function findCurrentApplication(
  db: Database,
  jobId: Id,
  candidateUserId: Id,
): Application | undefined {
  return db.applications
    .filter(
      (item) =>
        item.jobId === jobId && item.candidateUserId === candidateUserId,
    )
    .toSorted((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
}

export function event(
  from: ApplicationStatus | null,
  to: ApplicationStatus,
  byUserId: Id,
  ctx: MutationContext,
  note = "",
): ApplicationEvent {
  return { from, to, byUserId, at: ctx.now.toISOString(), note };
}

function checkApply(
  db: Database,
  input: ApplyInput,
  now: Date,
): ApplyError | null {
  const job = db.jobs.find((item) => item.id === input.jobId);
  if (!job || !isJobOpen(job, now)) return "vacante_no_disponible";
  // Hace falta el perfil con las cuatro secciones básicas; la disponibilidad no se exige.
  if (missingApplicationSections(db, input.candidateUserId, now).length > 0)
    return "perfil_requerido";
  const current = findCurrentApplication(
    db,
    input.jobId,
    input.candidateUserId,
  );
  // Política A.6: una postulación por vacante; tras retirarla se puede volver a postular.
  if (current && current.status !== "retirada") return "postulacion_duplicada";
  if (!input.hasConsent) return "consentimiento_requerido";
  if (input.coverLetter.length > COVER_LETTER_MAX) return "carta_muy_larga";
  return null;
}

export function applyToJob(
  db: Database,
  input: ApplyInput,
  ctx: MutationContext,
): Result<{ readonly db: Database; readonly applicationId: Id }, ApplyError> {
  const error = checkApply(db, input, ctx.now);
  if (error) return { ok: false, error };

  const at = ctx.now.toISOString();
  const application: Application = {
    id: ctx.newId(),
    jobId: input.jobId,
    candidateUserId: input.candidateUserId,
    status: "enviada",
    coverLetter: input.coverLetter.trim(),
    consentGrantedAt: at,
    discardReason: null,
    interview: null,
    recruiterNotes: "",
    rating: null,
    hire: null,
    history: [event(null, "enviada", input.candidateUserId, ctx)],
    createdAt: at,
  };
  const next = appendAudit(
    { ...db, applications: [...db.applications, application] },
    {
      actorUserId: input.candidateUserId,
      action: "postulacion.enviada",
      detail: `Vacante ${input.jobId}`,
    },
    ctx,
  );
  return { ok: true, value: { db: next, applicationId: application.id } };
}

export function withdrawApplication(
  db: Database,
  input: { readonly applicationId: Id; readonly candidateUserId: Id },
  ctx: MutationContext,
): Result<Database, WithdrawError> {
  const current = db.applications.find(
    (item) => item.id === input.applicationId,
  );
  if (!current || current.candidateUserId !== input.candidateUserId) {
    return { ok: false, error: "postulacion_no_encontrada" };
  }
  if (isApplicationClosed(current.status))
    return { ok: false, error: "postulacion_cerrada" };

  const withdrawn: Application = {
    ...current,
    status: "retirada",
    history: [
      ...current.history,
      event(current.status, "retirada", input.candidateUserId, ctx),
    ],
  };
  const next = {
    ...db,
    applications: db.applications.map((item) =>
      item.id === withdrawn.id ? withdrawn : item,
    ),
  };
  return {
    ok: true,
    value: appendAudit(
      next,
      {
        actorUserId: input.candidateUserId,
        action: "postulacion.retirada",
        detail: `Postulación ${withdrawn.id}`,
      },
      ctx,
    ),
  };
}
