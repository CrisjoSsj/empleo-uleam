// Indicadores del tablero de administración (F4: «el administrador consulta un tablero básico»).
// Funciones puras sobre la base simulada: cuentan por estado y miden el tiempo de verificación (fase 4 del SOP).

import type {
  ApplicationStatus,
  CompanyStatus,
  JobStatus,
} from "@/shared/domain/types";
import type { Database } from "@/shared/storage/database";

const MS_PER_HOUR = 3_600_000;
const PERCENT = 100;
const DECIMAL = 10;

export const COMPANY_STATUS_ORDER: readonly CompanyStatus[] = [
  "pendiente",
  "en_revision",
  "observada",
  "aprobada",
  "rechazada",
  "suspendida",
];

export const JOB_STATUS_ORDER: readonly JobStatus[] = [
  "borrador",
  "en_revision",
  "observada",
  "rechazada",
  "publicada",
  "pausada",
  "cerrada",
  "vencida",
];

export const APPLICATION_STATUS_ORDER: readonly ApplicationStatus[] = [
  "enviada",
  "en_revision",
  "preseleccionada",
  "entrevista",
  "evaluacion",
  "oferta",
  "contratada",
  "descartada",
  "retirada",
];

export interface Slice<K extends string> {
  readonly key: K;
  readonly count: number;
  // Porcentaje entero sobre el total de la categoría (0 si no hay datos).
  readonly percent: number;
}

export interface VerificationTime {
  // Empresas con una decisión posterior a su último envío.
  readonly resolved: number;
  readonly averageHours: number | null;
  readonly withinLimitPercent: number | null;
  readonly limitHours: number;
  readonly pending: number;
  readonly overdue: number;
}

export interface Indicators {
  readonly companies: readonly Slice<CompanyStatus>[];
  readonly jobs: readonly Slice<JobStatus>[];
  readonly applications: readonly Slice<ApplicationStatus>[];
  readonly totals: {
    readonly companies: number;
    readonly jobs: number;
    readonly applications: number;
  };
  readonly verification: VerificationTime;
}

// Porcentajes enteros que siempre suman 100 (método del resto mayor): redondear cada fila podía dar 101 %.
function slices<K extends string>(
  order: readonly K[],
  values: readonly K[],
): readonly Slice<K>[] {
  const total = values.length;
  const counts = order.map((key) => values.filter((value) => value === key).length);
  const exact = counts.map((count) => (total === 0 ? 0 : (count / total) * PERCENT));
  const percents = exact.map(Math.floor);
  let missing = total === 0 ? 0 : PERCENT - percents.reduce((sum, value) => sum + value, 0);
  const byRemainder = exact
    .map((value, index) => ({ index, remainder: value - Math.floor(value) }))
    .toSorted((a, b) => b.remainder - a.remainder || a.index - b.index);
  for (const { index } of byRemainder) {
    if (missing <= 0) break;
    percents[index] = (percents[index] ?? 0) + 1;
    missing -= 1;
  }
  return order.map((key, index) => ({
    key,
    count: counts[index] ?? 0,
    percent: percents[index] ?? 0,
  }));
}

function hoursFrom(startIso: string, endIso: string): number {
  return (new Date(endIso).getTime() - new Date(startIso).getTime()) / MS_PER_HOUR;
}

function verificationTime(db: Database, now: Date): VerificationTime {
  const limitHours = db.settings.companyReviewHours;
  const waiting = db.companies.filter(
    (company) => company.status === "pendiente" || company.status === "en_revision",
  );
  const overdue = waiting.filter(
    (company) =>
      company.submittedAt !== null &&
      hoursFrom(company.submittedAt, now.toISOString()) > limitHours,
  ).length;

  // Una empresa reenviada tras una observación empieza de nuevo: solo cuenta una decisión posterior al envío.
  const durations = db.companies.flatMap((company) => {
    const decision = company.reviews.findLast(
      (review) => review.decision !== "suspendida",
    );
    if (!decision || company.submittedAt === null) return [];
    const hours = hoursFrom(company.submittedAt, decision.decidedAt);
    return hours >= 0 ? [hours] : [];
  });

  const resolved = durations.length;
  const average =
    resolved === 0
      ? null
      : Math.round(
          (durations.reduce((sum, hours) => sum + hours, 0) / resolved) * DECIMAL,
        ) / DECIMAL;
  const within = durations.filter((hours) => hours <= limitHours).length;
  return {
    resolved,
    averageHours: average,
    withinLimitPercent:
      resolved === 0 ? null : Math.round((within / resolved) * PERCENT),
    limitHours,
    pending: waiting.length,
    overdue,
  };
}

export function computeIndicators(db: Database, now: Date): Indicators {
  return {
    companies: slices(COMPANY_STATUS_ORDER, db.companies.map((item) => item.status)),
    jobs: slices(JOB_STATUS_ORDER, db.jobs.map((item) => item.status)),
    applications: slices(
      APPLICATION_STATUS_ORDER,
      db.applications.map((item) => item.status),
    ),
    totals: {
      companies: db.companies.length,
      jobs: db.jobs.length,
      applications: db.applications.length,
    },
    verification: verificationTime(db, now),
  };
}
