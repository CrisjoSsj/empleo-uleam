// Emparejamiento por competencias (funcionalidad adicional, sección 10.5 del Modelo): reglas fijas y explicables.
// Es una ayuda: no puntúa a la persona, no descarta, no cambia ninguna postulación y no usa modelos de IA.

import type { Result } from "@/shared/domain/result";
import type { CandidateProfile, Id, Job, RequiredSkill, SkillEntry, SkillLevel } from "@/shared/domain/types";
import { appendAudit, type Database, type MutationContext } from "@/shared/storage/database";
import { isJobOpen } from "@/features/jobs/labels";

// Súbela cuando cambie el texto de la autorización: quien aceptó otra versión debe volver a decidir.
export const MATCHING_CONSENT_VERSION = "1.0 (diciembre de 2026)";

const LEVEL_ORDER: Readonly<Record<SkillLevel, number>> = { basico: 1, intermedio: 2, avanzado: 3 };

export type SkillMatchStatus = "cumple" | "nivel_menor" | "falta";

export interface MatchInput {
  readonly technicalSkills: readonly SkillEntry[];
}

export interface SkillMatch {
  readonly skill: string;
  readonly requiredLevel: SkillLevel;
  readonly candidateLevel: SkillLevel | null;
  readonly isMandatory: boolean;
  readonly status: SkillMatchStatus;
}

export interface SkillCount {
  readonly met: number;
  readonly total: number;
}

export interface SkillComparison {
  readonly items: readonly SkillMatch[];
  readonly mandatory: SkillCount;
  readonly desirable: SkillCount;
}

export type JobMatch =
  | { readonly status: "sin_consentimiento" | "perfil_sin_competencias" | "vacante_sin_competencias" }
  | { readonly status: "comparada"; readonly comparison: SkillComparison };

export type MatchingConsentError = "consentimiento_requerido" | "sin_permiso" | "consentimiento_no_activo";

// Lista blanca: lo único que entra a la comparación. Sexo, edad, etnia, discapacidad, nombre o cantón nunca pasan de aquí.
export function toMatchInput(profile: Pick<CandidateProfile, "technicalSkills">): MatchInput {
  return { technicalSkills: profile.technicalSkills.map(({ skill, level }) => ({ skill, level })) };
}

function compareSkill(input: MatchInput, required: RequiredSkill): SkillMatch {
  const candidateLevel = input.technicalSkills.find((item) => item.skill === required.skill)?.level ?? null;
  const base = {
    skill: required.skill,
    requiredLevel: required.level,
    candidateLevel,
    isMandatory: required.isMandatory,
  };
  if (!candidateLevel) return { ...base, status: "falta" };
  const isEnough = LEVEL_ORDER[candidateLevel] >= LEVEL_ORDER[required.level];
  return { ...base, status: isEnough ? "cumple" : "nivel_menor" };
}

function count(items: readonly SkillMatch[]): SkillCount {
  return { met: items.filter((item) => item.status === "cumple").length, total: items.length };
}

export function compareSkills(input: MatchInput, required: readonly RequiredSkill[]): SkillComparison {
  const items = required.map((skill) => compareSkill(input, skill));
  return {
    items,
    mandatory: count(items.filter((item) => item.isMandatory)),
    desirable: count(items.filter((item) => !item.isMandatory)),
  };
}

export function hasActiveMatchingConsent(db: Database, userId: Id): boolean {
  return db.consents.some(
    (item) =>
      item.userId === userId &&
      item.type === "uso_ia" &&
      item.version === MATCHING_CONSENT_VERSION &&
      item.revokedAt === null,
  );
}

export function grantMatchingConsent(
  db: Database,
  input: { readonly userId: Id; readonly hasConsent: boolean },
  ctx: MutationContext & { readonly ip: string },
): Result<Database, MatchingConsentError> {
  if (!input.hasConsent) return { ok: false, error: "consentimiento_requerido" };
  if (db.users.find((user) => user.id === input.userId)?.role !== "candidato")
    return { ok: false, error: "sin_permiso" };
  if (hasActiveMatchingConsent(db, input.userId)) return { ok: true, value: db };

  const consent = {
    id: ctx.newId(),
    userId: input.userId,
    type: "uso_ia" as const,
    version: MATCHING_CONSENT_VERSION,
    grantedAt: ctx.now.toISOString(),
    ip: ctx.ip,
    revokedAt: null,
  };
  return {
    ok: true,
    value: appendAudit(
      { ...db, consents: [...db.consents, consent] },
      {
        actorUserId: input.userId,
        action: "emparejamiento.autorizado",
        detail: `Versión ${MATCHING_CONSENT_VERSION}`,
      },
      ctx,
    ),
  };
}

export function revokeMatchingConsent(
  db: Database,
  userId: Id,
  ctx: MutationContext,
): Result<Database, MatchingConsentError> {
  if (!hasActiveMatchingConsent(db, userId)) return { ok: false, error: "consentimiento_no_activo" };
  const revokedAt = ctx.now.toISOString();
  const consents = db.consents.map((item) =>
    item.userId === userId && item.type === "uso_ia" && item.revokedAt === null ? { ...item, revokedAt } : item,
  );
  return {
    ok: true,
    value: appendAudit(
      { ...db, consents },
      { actorUserId: userId, action: "emparejamiento.retirado", detail: "" },
      ctx,
    ),
  };
}

// Única puerta de entrada para la UI: sin consentimiento vigente no hay comparación, tampoco para la empresa.
export function matchJob(db: Database, candidateUserId: Id, job: Pick<Job, "skills">): JobMatch {
  if (!hasActiveMatchingConsent(db, candidateUserId)) return { status: "sin_consentimiento" };
  const profile = db.candidates.find((item) => item.userId === candidateUserId);
  if (!profile || profile.technicalSkills.length === 0) return { status: "perfil_sin_competencias" };
  if (job.skills.length === 0) return { status: "vacante_sin_competencias" };
  return { status: "comparada", comparison: compareSkills(toMatchInput(profile), job.skills) };
}

export interface JobMatchItem {
  readonly job: Job;
  readonly match: JobMatch;
}

// Orden visible para el candidato: menos obligatorias pendientes y, si empatan, más competencias cumplidas.
function byPendingSkills(a: JobMatchItem, b: JobMatchItem): number {
  if (a.match.status !== "comparada" || b.match.status !== "comparada")
    return Number(a.match.status !== "comparada") - Number(b.match.status !== "comparada");
  const [first, second] = [a.match.comparison, b.match.comparison];
  const pending = (item: SkillComparison) => item.mandatory.total - item.mandatory.met;
  const met = (item: SkillComparison) => item.mandatory.met + item.desirable.met;
  return pending(first) - pending(second) || met(second) - met(first);
}

export function listJobMatches(db: Database, candidateUserId: Id, now: Date): readonly JobMatchItem[] {
  if (!hasActiveMatchingConsent(db, candidateUserId)) return [];
  return db.jobs
    .filter((job) => isJobOpen(job, now))
    .map((job) => ({ job, match: matchJob(db, candidateUserId, job) }))
    .toSorted(byPendingSkills);
}
