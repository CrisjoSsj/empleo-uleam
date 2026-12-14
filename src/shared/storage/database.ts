// Base de datos simulada del prototipo: un solo documento JSON guardado en localStorage.
// Todas las operaciones devuelven una copia nueva (inmutabilidad); nada se modifica en el lugar.

import type {
  Application,
  AuditEntry,
  CandidateProfile,
  Company,
  ConsentRecord,
  EmailVerification,
  Id,
  Job,
  PlatformSettings,
  Session,
  User,
} from "@/shared/domain/types";

export const DB_SCHEMA_VERSION = 1;

export interface PendingSecondFactor {
  readonly userId: Id;
  readonly code: string;
  readonly expiresAt: string;
}

export interface Database {
  readonly schemaVersion: typeof DB_SCHEMA_VERSION;
  readonly settings: PlatformSettings;
  readonly users: readonly User[];
  readonly consents: readonly ConsentRecord[];
  readonly emailVerifications: readonly EmailVerification[];
  readonly session: Session | null;
  readonly pendingSecondFactor: PendingSecondFactor | null;
  readonly companies: readonly Company[];
  readonly candidates: readonly CandidateProfile[];
  readonly jobs: readonly Job[];
  readonly applications: readonly Application[];
  readonly audit: readonly AuditEntry[];
}

// SBU: parámetro administrable (A.1). Confirmar el valor vigente antes de la entrega.
export const DEFAULT_SETTINGS: PlatformSettings = {
  basicSalary: 482,
  companyReviewHours: 48,
  termsVersion: "1.0 (diciembre de 2026)",
  privacyVersion: "1.0 (diciembre de 2026)",
};

export function createEmptyDatabase(): Database {
  return {
    schemaVersion: DB_SCHEMA_VERSION,
    settings: DEFAULT_SETTINGS,
    users: [],
    consents: [],
    emailVerifications: [],
    session: null,
    pendingSecondFactor: null,
    companies: [],
    candidates: [],
    jobs: [],
    applications: [],
    audit: [],
  };
}

// A.1: el prototipo no conoce la IP real; los consentimientos guardan este valor.
export const SIMULATED_IP = "IP simulada (prototipo)";

export interface MutationContext {
  readonly now: Date;
  readonly newId: () => string;
}

export function appendAudit(
  db: Database,
  entry: {
    readonly actorUserId: Id | null;
    readonly action: string;
    readonly detail: string;
  },
  ctx: MutationContext,
): Database {
  const record: AuditEntry = {
    id: ctx.newId(),
    at: ctx.now.toISOString(),
    ...entry,
  };
  return { ...db, audit: [...db.audit, record] };
}

export function isDatabase(value: unknown): value is Database {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Partial<Database>;
  return (
    candidate.schemaVersion === DB_SCHEMA_VERSION &&
    Array.isArray(candidate.users)
  );
}
