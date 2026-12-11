// Reglas de F2 (registro de empresa y verificación) como funciones puras sobre la base simulada.
// Fase 4 del SOP: la Unidad de Empleabilidad decide en máximo 48 horas laborables (A.17, A.18).

import type { Result } from "@/features/auth/domain";
import type {
  Company,
  CompanyReview,
  CompanySize,
  Id,
  OrganizationType,
  UploadedDocument,
} from "@/shared/domain/types";
import { canTransitionCompany } from "@/shared/domain/workflows";
import {
  appendAudit,
  type Database,
  type MutationContext,
} from "@/shared/storage/database";

export const MIN_REVIEW_REASON_LENGTH = 10;

export interface CompanyInput {
  readonly organizationType: OrganizationType;
  readonly ruc: string;
  readonly legalName: string;
  readonly tradeName: string;
  readonly sectors: readonly string[];
  readonly size: CompanySize;
  readonly employees: number;
  readonly foundedYear: number;
  readonly description: string;
  readonly website: string;
  readonly province: string;
  readonly canton: string;
  readonly address: string;
  readonly phone: string;
  readonly institutionalEmail: string;
  readonly legalRepresentative: Company["legalRepresentative"];
  readonly documents: {
    readonly ruc: UploadedDocument;
    readonly appointment: UploadedDocument;
    readonly representativeId: UploadedDocument;
  };
  readonly hasAcceptedAuthorization: boolean;
}

export type SubmitCompanyError =
  | "no_autorizada"
  | "autorizacion_no_aceptada"
  | "ruc_registrado"
  | "no_editable";

export type ReviewError =
  | "no_autorizada"
  | "empresa_inexistente"
  | "transicion_invalida"
  | "motivo_requerido";

export type ReviewDecision = "aprobada" | "observada" | "rechazada";

// Una empresa solo puede registrarse una vez; si fue observada, corrige y reenvía.
export function canEditCompany(company: Company | undefined): boolean {
  return company === undefined || company.status === "observada";
}

export function submitCompany(
  db: Database,
  ownerUserId: Id,
  input: CompanyInput,
  ctx: MutationContext,
): Result<{ db: Database; company: Company }, SubmitCompanyError> {
  const owner = db.users.find((user) => user.id === ownerUserId);
  if (!owner || owner.role !== "empresa" || owner.status !== "activa") {
    return { ok: false, error: "no_autorizada" };
  }
  const { hasAcceptedAuthorization, ...data } = input;
  if (!hasAcceptedAuthorization) {
    return { ok: false, error: "autorizacion_no_aceptada" };
  }
  const existing = db.companies.find((item) => item.ownerUserId === ownerUserId);
  if (!canEditCompany(existing)) return { ok: false, error: "no_editable" };
  const rucTaken = db.companies.some(
    (item) => item.ruc === input.ruc.trim() && item.ownerUserId !== ownerUserId,
  );
  if (rucTaken) return { ok: false, error: "ruc_registrado" };

  const now = ctx.now.toISOString();
  const company: Company = {
    ...data,
    ruc: input.ruc.trim(),
    legalName: input.legalName.trim(),
    tradeName: input.tradeName.trim(),
    id: existing?.id ?? ctx.newId(),
    ownerUserId,
    // Reenvío de una observada: vuelve a revisión (A.18). Primer envío: pendiente.
    status: existing ? "en_revision" : "pendiente",
    logoUrl: existing?.logoUrl ?? null,
    submittedAt: now,
    reviews: existing?.reviews ?? [],
  };

  const companies = existing
    ? db.companies.map((item) => (item.id === company.id ? company : item))
    : [...db.companies, company];
  const consent = {
    id: ctx.newId(),
    userId: ownerUserId,
    type: "tratamiento_datos" as const,
    version: db.settings.privacyVersion,
    grantedAt: now,
    ip: "IP simulada (prototipo)",
    revokedAt: null,
  };
  const next = appendAudit(
    { ...db, companies, consents: [...db.consents, consent] },
    {
      actorUserId: ownerUserId,
      action: existing ? "empresa.reenviada" : "empresa.registrada",
      detail: `${company.legalName} (RUC ${company.ruc})`,
    },
    ctx,
  );
  return { ok: true, value: { db: next, company } };
}

function updateCompany(
  db: Database,
  companyId: Id,
  change: (company: Company) => Company,
): Database {
  return {
    ...db,
    companies: db.companies.map((item) =>
      item.id === companyId ? change(item) : item,
    ),
  };
}

// «Iniciar revisión»: Pendiente → En revisión (el reloj de 48 h ya corre desde el envío).
export function startCompanyReview(
  db: Database,
  companyId: Id,
  adminUserId: Id,
  ctx: MutationContext,
): Result<Database, ReviewError> {
  const admin = db.users.find((user) => user.id === adminUserId);
  if (admin?.role !== "admin") return { ok: false, error: "no_autorizada" };
  const company = db.companies.find((item) => item.id === companyId);
  if (!company) return { ok: false, error: "empresa_inexistente" };
  if (!canTransitionCompany(company.status, "en_revision")) {
    return { ok: false, error: "transicion_invalida" };
  }
  const next = appendAudit(
    updateCompany(db, companyId, (item) => ({ ...item, status: "en_revision" })),
    {
      actorUserId: adminUserId,
      action: "empresa.revision_iniciada",
      detail: company.legalName,
    },
    ctx,
  );
  return { ok: true, value: next };
}

// A.17: observar o rechazar exige un motivo visible para la empresa; aprobar habilita publicar vacantes.
export function decideCompany(
  db: Database,
  input: {
    readonly companyId: Id;
    readonly decision: ReviewDecision;
    readonly reason: string;
  },
  adminUserId: Id,
  ctx: MutationContext,
): Result<Database, ReviewError> {
  const admin = db.users.find((user) => user.id === adminUserId);
  if (admin?.role !== "admin") return { ok: false, error: "no_autorizada" };
  const company = db.companies.find((item) => item.id === input.companyId);
  if (!company) return { ok: false, error: "empresa_inexistente" };
  if (!canTransitionCompany(company.status, input.decision)) {
    return { ok: false, error: "transicion_invalida" };
  }
  const reason = input.reason.trim();
  if (input.decision !== "aprobada" && reason.length < MIN_REVIEW_REASON_LENGTH) {
    return { ok: false, error: "motivo_requerido" };
  }
  const review: CompanyReview = {
    decision: input.decision,
    reason,
    reviewerId: adminUserId,
    decidedAt: ctx.now.toISOString(),
  };
  const next = appendAudit(
    updateCompany(db, company.id, (item) => ({
      ...item,
      status: input.decision,
      reviews: [...item.reviews, review],
    })),
    {
      actorUserId: adminUserId,
      action: `empresa.${input.decision}`,
      detail: `${company.legalName}${reason ? `: ${reason}` : ""}`,
    },
    ctx,
  );
  return { ok: true, value: next };
}
