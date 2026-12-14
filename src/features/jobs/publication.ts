import { CONTRACT_TYPES, MANABI_CANTONS, TECHNICAL_SKILLS, ULEAM_CAREERS } from "@/shared/domain/catalogs";
import type { Result } from "@/shared/domain/result";
import type { Company, Id, Job, JobDecision } from "@/shared/domain/types";
import { canCompanyPublishJobs, canTransitionJob, isApplicationClosed } from "@/shared/domain/workflows";
import { appendAudit, type Database, type MutationContext } from "@/shared/storage/database";
import { parseDate, validateAmount, validateConsent, validateDate, validateDateRange, validateText } from "@/shared/validation/rules";
import { KIND_LABEL, MODE_LABEL } from "./labels";

export const PUBLICATION_DECLARATION = "Confirmo que la vacante contiene datos ficticios y autorizo su publicación una vez aprobada.";
const DECLARATION_VERSION = "vacantes-1.0";
export const NOT_APPROVED = "Publicar vacantes se habilita cuando la empresa esté aprobada.";
const UNAVAILABLE = "La vacante ya no está disponible para esta acción. Actualiza la página y revisa su estado.";
const NO_ACCESS = "Ingresa con una cuenta activa y autorizada para realizar esta acción.";

export const SKILL_LEVEL_LABEL = { basico: "Básico", intermedio: "Intermedio", avanzado: "Avanzado" } as const;

export interface JobInput {
  readonly title: string;
  readonly area: string;
  readonly description: string;
  readonly kind: Job["kind"] | "";
  readonly openings: string;
  readonly careers: Job["careers"];
  readonly minEducation: string;
  readonly minExperience: string;
  readonly skills: Job["skills"];
  readonly mode: Job["mode"] | "";
  readonly canton: string;
  readonly contractType: string;
  readonly schedule: string;
  readonly salaryMin: string;
  readonly salaryMax: string;
  readonly isSalaryHidden: boolean;
  readonly opensOn: string;
  readonly closesOn: string;
  readonly confirmsPublication: boolean;
}

export type JobFieldErrors = Partial<Record<keyof JobInput, string | undefined>>;
export type JobDecisionErrors = { reason?: string | undefined; decision?: string | undefined };
export type JobError = { readonly message: string; readonly fields?: JobFieldErrors & JobDecisionErrors };
export type JobResult = Result<{ readonly db: Database; readonly job: Job }, JobError>;
export type JobCompanyAction = "pausada" | "publicada" | "cerrada";
export type JobSaveAction = "guardar" | "enviar";

export function approvedJobCompany(db: Database, userId: Id): Company | undefined {
  if (!db.users.some((user) => user.id === userId && user.role === "empresa" && user.status === "activa")) return;
  return db.companies.find((company) => company.ownerUserId === userId && canCompanyPublishJobs(company.status));
}

export function canEditJob(job: Job): boolean {
  return canTransitionJob(job.status, "en_revision");
}

function dateParts(value: string) {
  const [day, month, year] = value.trim().split("/");
  return `${year}-${month}-${day}`;
}

// El plazo de A.5 se interpreta con el horario del Ecuador continental.
function jobDate(value: string, isEnd = false) {
  return new Date(`${dateParts(value)}T${isEnd ? "23:59:59.999" : "00:00:00.000"}-05:00`);
}

function requiredOption(value: string, options: readonly string[], message: string) {
  return options.includes(value) ? null : message;
}

function salaryInput(value: string) {
  return value.replace(",", ".");
}

export function validateJob(input: JobInput, basicSalary: number, now: Date, action: JobSaveAction): JobFieldErrors {
  const minSalary = { min: basicSalary, minLabel: "el SBU" };
  const salaryMin = salaryInput(input.salaryMin);
  const salaryMax = salaryInput(input.salaryMax);
  const validateSalary = (value: string) => validateAmount(value, minSalary) ??
    (Number.isFinite(Number(value)) ? null : "Escribe un monto en dólares que se pueda representar.");
  const opens = parseDate(input.opensOn);
  const closes = parseDate(input.closesOn);
  const hasDuplicateSkills = new Set(input.skills.map((item) => item.skill)).size !== input.skills.length;
  const validated = {
    title: validateText(input.title, { min: 5, max: 100 }),
    area: validateText(input.area, { min: 2, max: 70 }),
    kind: requiredOption(input.kind, Object.keys(KIND_LABEL), "Elige empleo, pasantía o proyecto."),
    openings: /^[1-9]\d{0,2}$/.test(input.openings.trim()) ? null : "Escribe un número entero entre 1 y 999.",
    description: validateText(input.description, { min: 20, max: 1800 }),
    careers: input.careers.length > 0 && input.careers.every((career) => (ULEAM_CAREERS as readonly string[]).includes(career)) ? null : "Añade al menos una carrera del catálogo ULEAM.",
    minEducation: validateText(input.minEducation, { min: 2, max: 100 }),
    minExperience: validateText(input.minExperience, { min: 2, max: 100 }),
    skills: hasDuplicateSkills || input.skills.some(({ skill, level }) => !(TECHNICAL_SKILLS as readonly string[]).includes(skill) || !Object.hasOwn(SKILL_LEVEL_LABEL, level)) ? "Usa competencias distintas del catálogo con un nivel válido." : null,
    mode: requiredOption(input.mode, Object.keys(MODE_LABEL), "Elige una modalidad de trabajo."),
    canton: requiredOption(input.canton, MANABI_CANTONS, "Elige un cantón del catálogo."),
    contractType: requiredOption(input.contractType, CONTRACT_TYPES, "Elige un tipo de contrato."),
    schedule: validateText(input.schedule, { min: 3, max: 100 }),
    salaryMin: validateSalary(salaryMin),
    salaryMax: validateSalary(salaryMax) ?? (Number(salaryMax) < Number(salaryMin) ? "El salario máximo debe igualar o superar al mínimo." : null),
    opensOn: validateDate(input.opensOn),
    closesOn: validateDateRange(input.opensOn, input.closesOn) ??
      (opens && closes && closes <= opens ? "La fecha de cierre debe ser posterior a la de inicio." :
        closes && jobDate(input.closesOn, true) <= now ? "Elige una fecha de cierre que aún no haya pasado." : null),
    confirmsPublication: action === "enviar" ? validateConsent(input.confirmsPublication) : null,
  } satisfies Record<Exclude<keyof JobInput, "isSalaryHidden">, string | null>;
  return Object.fromEntries(Object.entries(validated).filter(([, error]) => error !== null));
}

function persistJob(db: Database, job: Job, actorUserId: Id, ctx: MutationContext): JobResult {
  const jobs = db.jobs.some(({ id }) => id === job.id)
    ? db.jobs.map((item) => item.id === job.id ? job : item)
    : [...db.jobs, job];
  const next = appendAudit({ ...db, jobs }, {
    actorUserId, action: `vacante.${job.status}`, detail: `${job.title} (${job.id})`,
  }, ctx);
  return { ok: true, value: { db: next, job } };
}

export function saveJob(
  db: Database,
  { jobId, input, action }: { readonly jobId?: Id; readonly input: JobInput; readonly action: JobSaveAction },
  userId: Id,
  ctx: MutationContext,
): JobResult {
  const company = approvedJobCompany(db, userId);
  if (!company) return { ok: false, error: { message: NOT_APPROVED } };
  const existing = db.jobs.find(({ id }) => id === jobId);
  if (jobId && (!existing || existing.companyId !== company.id || !canEditJob(existing))) {
    return { ok: false, error: { message: UNAVAILABLE } };
  }
  const fields = validateJob(input, db.settings.basicSalary, ctx.now, action);
  if (Object.keys(fields).length || !input.kind || !input.mode) {
    return { ok: false, error: { message: "Corrige los campos indicados e inténtalo de nuevo.", fields } };
  }
  const at = ctx.now.toISOString();
  const job: Job = {
    ...existing,
    id: existing?.id ?? ctx.newId(),
    companyId: company.id,
    status: action === "enviar" ? "en_revision" : existing?.status ?? "borrador",
    title: input.title.trim(),
    area: input.area.trim(),
    kind: input.kind,
    openings: Number(input.openings),
    description: input.description.trim(),
    careers: [...new Set(input.careers)],
    minEducation: input.minEducation.trim(),
    minExperience: input.minExperience.trim(),
    skills: input.skills,
    mode: input.mode,
    canton: input.canton,
    contractType: input.contractType,
    schedule: input.schedule.trim(),
    salaryMin: Number(salaryInput(input.salaryMin)),
    salaryMax: Number(salaryInput(input.salaryMax)),
    isSalaryHidden: input.isSalaryHidden,
    publishedAt: existing?.publishedAt ?? null,
    opensAt: jobDate(input.opensOn).toISOString(),
    closesAt: jobDate(input.closesOn, true).toISOString(),
    createdAt: existing?.createdAt ?? at,
    ...(action === "enviar" && { publicationConfirmation: { version: DECLARATION_VERSION, at } }),
  };
  return persistJob(db, job, userId, ctx);
}

export function jobDecisionErrors(decision: JobDecision | "", reason: string) {
  return { decision: decision ? undefined : "Elige si vas a publicar, observar o rechazar la vacante.", reason: validateText(reason, { min: 10, max: 600 }) ?? undefined };
}

export function decideJob(db: Database, input: { readonly jobId: Id; readonly decision: JobDecision; readonly reason: string }, userId: Id, ctx: MutationContext): JobResult {
  if (!db.users.some((user) => user.id === userId && user.role === "admin" && user.status === "activa")) {
    return { ok: false, error: { message: NO_ACCESS } };
  }
  const job = db.jobs.find(({ id }) => id === input.jobId);
  if (!job || job.status !== "en_revision" || !canTransitionJob(job.status, input.decision)) return { ok: false, error: { message: UNAVAILABLE } };
  const fields = jobDecisionErrors(input.decision, input.reason);
  if (fields.reason) return { ok: false, error: { message: "Corrige el motivo de la decisión.", fields } };
  if (input.decision === "publicada") {
    const company = db.companies.find(({ id }) => id === job.companyId);
    if (!company || !canCompanyPublishJobs(company.status)) return { ok: false, error: { message: "La empresa debe estar aprobada para publicar esta vacante." } };
    if (new Date(job.closesAt) <= ctx.now) return { ok: false, error: { message: "El plazo de postulación terminó. Observa la vacante para que la empresa corrija las fechas." } };
  }
  const review = { decision: input.decision, reason: input.reason.trim(), reviewerId: userId, decidedAt: ctx.now.toISOString() };
  return persistJob(db, {
    ...job, status: input.decision,
    publishedAt: input.decision === "publicada" ? review.decidedAt : null,
    reviews: [...(job.reviews ?? []), review],
  }, userId, ctx);
}

export function manageJob(db: Database, jobId: Id, status: JobCompanyAction, userId: Id, ctx: MutationContext): JobResult {
  const company = approvedJobCompany(db, userId);
  if (!company) return { ok: false, error: { message: NOT_APPROVED } };
  const job = db.jobs.find(({ id }) => id === jobId);
  if (!job || job.companyId !== company.id || (job.status !== "publicada" && job.status !== "pausada") || !canTransitionJob(job.status, status)) {
    return { ok: false, error: { message: UNAVAILABLE } };
  }
  if (status === "publicada" && new Date(job.closesAt) <= ctx.now) return { ok: false, error: { message: "La fecha de cierre ya pasó. Cierra la vacante o crea una nueva." } };
  const reason = "La vacante se cerró sin contratación";
  const applications = status === "cerrada" ? db.applications.map((item) => {
    if (item.jobId !== jobId || isApplicationClosed(item.status)) return item;
    return {
      ...item, status: "descartada" as const, discardReason: reason,
      history: [...item.history, { from: item.status, to: "descartada" as const, byUserId: userId, at: ctx.now.toISOString(), note: reason }],
    };
  }) : db.applications;
  return persistJob({ ...db, applications }, { ...job, status }, userId, ctx);
}
