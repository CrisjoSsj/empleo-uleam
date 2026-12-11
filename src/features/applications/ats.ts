// ATS básico (A.7 y A.8): la empresa mueve cada postulación por el embudo, la descarta con motivo
// o registra la contratación; al completar las plazas la vacante se cierra y se avisa al resto.

import type { Result } from "@/shared/domain/result";
import {
  CONTRACT_TYPES,
  DISCARD_REASONS,
  INTERVIEW_MODES,
  SALARY_RANGES,
} from "@/shared/domain/catalogs";
import type {
  Application,
  ApplicationStatus,
  Id,
  Job,
} from "@/shared/domain/types";
import {
  canTransitionApplication,
  isApplicationClosed,
} from "@/shared/domain/workflows";
import {
  appendAudit,
  type Database,
  type MutationContext,
} from "@/shared/storage/database";
import { event } from "./domain";

export type AtsError =
  | "postulacion_no_encontrada"
  | "sin_permiso"
  | "transicion_invalida"
  | "motivo_requerido"
  | "fecha_pasada"
  | "datos_entrevista"
  | "fecha_inicio_invalida"
  | "cargo_invalido"
  | "contrato_invalido"
  | "rango_invalido";

// Pasos que no piden datos extra; entrevista, contratación y descarte tienen su propia función.
export const SIMPLE_STEPS = [
  "en_revision",
  "preseleccionada",
  "evaluacion",
  "oferta",
] as const;
export type SimpleStep = (typeof SIMPLE_STEPS)[number];

const POSITION_MIN = 5;
const POSITION_MAX = 100;
const PLACE_MIN = 3;
const OPENING_FILLED_REASON = "Se eligió a otra persona para la plaza";

interface ActorInput {
  readonly applicationId: Id;
  readonly actorUserId: Id;
}

type Target = { readonly application: Application; readonly job: Job };

// Solo la empresa dueña de la vacante gestiona sus postulaciones.
function findOwned(db: Database, input: ActorInput): Result<Target, AtsError> {
  const application = db.applications.find(
    (item) => item.id === input.applicationId,
  );
  const job = db.jobs.find((item) => item.id === application?.jobId);
  if (!application || !job)
    return { ok: false, error: "postulacion_no_encontrada" };
  const company = db.companies.find((item) => item.id === job.companyId);
  if (company?.ownerUserId !== input.actorUserId)
    return { ok: false, error: "sin_permiso" };
  return { ok: true, value: { application, job } };
}

function moved(
  application: Application,
  to: ApplicationStatus,
  actorUserId: Id,
  ctx: MutationContext,
  note = "",
): Application {
  return {
    ...application,
    status: to,
    history: [
      ...application.history,
      event(application.status, to, actorUserId, ctx, note),
    ],
  };
}

function save(
  db: Database,
  changed: readonly Application[],
  actorUserId: Id,
  action: string,
  ctx: MutationContext,
): Database {
  const byId = new Map(changed.map((item) => [item.id, item]));
  const next: Database = {
    ...db,
    applications: db.applications.map((item) => byId.get(item.id) ?? item),
  };
  return changed.reduce<Database>(
    (acc, item) =>
      appendAudit(
        acc,
        {
          actorUserId,
          action,
          detail: `Postulación ${item.id}: ${item.status}`,
        },
        ctx,
      ),
    next,
  );
}

function transition(
  db: Database,
  input: ActorInput,
  to: ApplicationStatus,
  change: (application: Application) => Application,
  ctx: MutationContext,
): Result<Database, AtsError> {
  const found = findOwned(db, input);
  if (!found.ok) return found;
  if (!canTransitionApplication(found.value.application.status, to))
    return { ok: false, error: "transicion_invalida" };
  const next = change(
    moved(found.value.application, to, input.actorUserId, ctx),
  );
  return {
    ok: true,
    value: save(db, [next], input.actorUserId, "postulacion.estado", ctx),
  };
}

export function advanceApplication(
  db: Database,
  input: ActorInput & { readonly to: ApplicationStatus },
  ctx: MutationContext,
): Result<Database, AtsError> {
  if (!(SIMPLE_STEPS as readonly ApplicationStatus[]).includes(input.to))
    return { ok: false, error: "transicion_invalida" };
  return transition(db, input, input.to, (application) => application, ctx);
}

export function scheduleInterview(
  db: Database,
  input: ActorInput & {
    readonly at: string;
    readonly mode: string;
    readonly place: string;
  },
  ctx: MutationContext,
): Result<Database, AtsError> {
  const at = new Date(input.at);
  if (Number.isNaN(at.getTime()) || at <= ctx.now)
    return { ok: false, error: "fecha_pasada" };
  const place = input.place.trim();
  if (
    !(INTERVIEW_MODES as readonly string[]).includes(input.mode) ||
    place.length < PLACE_MIN
  ) {
    return { ok: false, error: "datos_entrevista" };
  }
  const interview = { at: at.toISOString(), mode: input.mode, place };
  return transition(
    db,
    input,
    "entrevista",
    (application) => ({ ...application, interview }),
    ctx,
  );
}

export function discardApplication(
  db: Database,
  input: ActorInput & { readonly reason: string },
  ctx: MutationContext,
): Result<Database, AtsError> {
  if (!(DISCARD_REASONS as readonly string[]).includes(input.reason))
    return { ok: false, error: "motivo_requerido" };
  return transition(
    db,
    input,
    "descartada",
    (application) => ({ ...application, discardReason: input.reason }),
    ctx,
  );
}

export interface HireInput extends ActorInput {
  readonly startDate: string;
  readonly contractType: string;
  readonly salaryRange: string;
  readonly position: string;
}

function checkHire(input: HireInput, job: Job): AtsError | null {
  // A.8: la fecha de inicio no puede ser anterior al día de publicación; puede ser futura.
  const publishedDay = (job.publishedAt ?? job.createdAt).slice(0, 10);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(input.startDate) ||
    input.startDate < publishedDay
  )
    return "fecha_inicio_invalida";
  const position = input.position.trim();
  if (position.length < POSITION_MIN || position.length > POSITION_MAX)
    return "cargo_invalido";
  if (!(CONTRACT_TYPES as readonly string[]).includes(input.contractType))
    return "contrato_invalido";
  if (!(SALARY_RANGES as readonly string[]).includes(input.salaryRange))
    return "rango_invalido";
  return null;
}

// Al llenar las plazas, la vacante se cierra y las postulaciones abiertas reciben el motivo (nadie queda esperando).
function closeIfFilled(
  db: Database,
  job: Job,
  actorUserId: Id,
  ctx: MutationContext,
): Database {
  const hires = db.applications.filter(
    (item) => item.jobId === job.id && item.status === "contratada",
  ).length;
  if (hires < job.openings) return db;
  const pending = db.applications
    .filter(
      (item) => item.jobId === job.id && !isApplicationClosed(item.status),
    )
    .map((item) => ({
      ...moved(item, "descartada", actorUserId, ctx, OPENING_FILLED_REASON),
      discardReason: OPENING_FILLED_REASON,
    }));
  const closed = {
    ...db,
    jobs: db.jobs.map((item) =>
      item.id === job.id ? { ...item, status: "cerrada" as const } : item,
    ),
  };
  const withPending = save(
    closed,
    pending,
    actorUserId,
    "postulacion.estado",
    ctx,
  );
  return appendAudit(
    withPending,
    {
      actorUserId,
      action: "vacante.cerrada",
      detail: `Vacante ${job.id}: plazas completas`,
    },
    ctx,
  );
}

export function hireCandidate(
  db: Database,
  input: HireInput,
  ctx: MutationContext,
): Result<Database, AtsError> {
  const found = findOwned(db, input);
  if (!found.ok) return found;
  if (found.value.application.status !== "oferta")
    return { ok: false, error: "transicion_invalida" };
  const error = checkHire(input, found.value.job);
  if (error) return { ok: false, error };

  const hire = {
    startDate: input.startDate,
    contractType: input.contractType,
    salaryRange: input.salaryRange,
    position: input.position.trim(),
    recordedAt: ctx.now.toISOString(),
    confirmedAt: null,
  };
  const hired = {
    ...moved(found.value.application, "contratada", input.actorUserId, ctx),
    hire,
  };
  const next = save(
    db,
    [hired],
    input.actorUserId,
    "contratacion.registrada",
    ctx,
  );
  return {
    ok: true,
    value: closeIfFilled(next, found.value.job, input.actorUserId, ctx),
  };
}

export function confirmHire(
  db: Database,
  input: { readonly applicationId: Id; readonly candidateUserId: Id },
  ctx: MutationContext,
): Result<Database, "postulacion_no_encontrada" | "contratacion_no_pendiente"> {
  const application = db.applications.find(
    (item) => item.id === input.applicationId,
  );
  if (!application || application.candidateUserId !== input.candidateUserId) {
    return { ok: false, error: "postulacion_no_encontrada" };
  }
  if (!application.hire || application.hire.confirmedAt)
    return { ok: false, error: "contratacion_no_pendiente" };
  const confirmed = {
    ...application,
    hire: { ...application.hire, confirmedAt: ctx.now.toISOString() },
  };
  return {
    ok: true,
    value: appendAudit(
      {
        ...db,
        applications: db.applications.map((item) =>
          item.id === confirmed.id ? confirmed : item,
        ),
      },
      {
        actorUserId: input.candidateUserId,
        action: "contratacion.confirmada",
        detail: `Postulación ${confirmed.id}`,
      },
      ctx,
    ),
  };
}
