import type { ApplicationStatus, CompanyStatus, JobStatus } from "./types";

// Transiciones permitidas de la empresa (A.18 y fase 4 del SOP).
const COMPANY_TRANSITIONS: Readonly<
  Record<CompanyStatus, readonly CompanyStatus[]>
> = {
  pendiente: ["en_revision", "rechazada"],
  en_revision: ["aprobada", "observada", "rechazada"],
  observada: ["en_revision", "rechazada"],
  aprobada: ["suspendida"],
  suspendida: ["aprobada"],
  rechazada: [],
};

export function canTransitionCompany(
  from: CompanyStatus,
  to: CompanyStatus,
): boolean {
  return COMPANY_TRANSITIONS[from].includes(to);
}

// Regla del Modelo: la empresa no publica vacantes hasta estar «Aprobada».
export function canCompanyPublishJobs(status: CompanyStatus): boolean {
  return status === "aprobada";
}

const JOB_TRANSITIONS: Readonly<Record<JobStatus, readonly JobStatus[]>> = {
  borrador: ["en_revision"],
  en_revision: ["publicada", "observada", "rechazada"],
  observada: ["en_revision"],
  rechazada: [],
  publicada: ["pausada", "cerrada"],
  pausada: ["publicada", "cerrada"],
  cerrada: [],
  vencida: [],
};

export function canTransitionJob(from: JobStatus, to: JobStatus): boolean {
  return JOB_TRANSITIONS[from].includes(to);
}

export const APPLICATION_END_STATES = [
  "contratada",
  "descartada",
  "retirada",
] as const;

const APPLICATION_EXITS: readonly ApplicationStatus[] = [
  "descartada",
  "retirada",
];

// Embudo de selección (A.7); descartar o retirar es posible desde cualquier estado abierto.
const APPLICATION_FORWARD: Readonly<
  Record<ApplicationStatus, readonly ApplicationStatus[]>
> = {
  enviada: ["en_revision"],
  en_revision: ["preseleccionada"],
  preseleccionada: ["entrevista"],
  entrevista: ["evaluacion", "oferta"],
  evaluacion: ["oferta"],
  oferta: ["contratada"],
  contratada: [],
  descartada: [],
  retirada: [],
};

export function isApplicationClosed(status: ApplicationStatus): boolean {
  return (APPLICATION_END_STATES as readonly ApplicationStatus[]).includes(
    status,
  );
}

export function canTransitionApplication(
  from: ApplicationStatus,
  to: ApplicationStatus,
): boolean {
  if (isApplicationClosed(from)) return false;
  return (
    APPLICATION_FORWARD[from].includes(to) || APPLICATION_EXITS.includes(to)
  );
}
