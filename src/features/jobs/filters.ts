import type { Job, JobKind, WorkMode } from "@/shared/domain/types";

// Filtros de búsqueda del candidato (F4). null significa "cualquiera".
export interface JobFilters {
  readonly mode: WorkMode | null;
  readonly kind: JobKind | null;
  readonly canton: string | null;
  readonly minSalary: number | null;
}

export const NO_FILTERS: JobFilters = {
  mode: null,
  kind: null,
  canton: null,
  minSalary: null,
};

// Pisos de salario que ofrece el filtro; el primero es el SBU vigente de la configuración.
export const SALARY_FLOORS = [600, 800, 1000] as const;

function matchesSalary(job: Job, minSalary: number | null): boolean {
  if (minSalary === null) return true;
  // Un salario oculto no participa: filtrarlo revelaría el monto que la empresa decidió no mostrar.
  if (job.isSalaryHidden) return false;
  return job.salaryMax >= minSalary;
}

export function matchesFilters(job: Job, filters: JobFilters): boolean {
  return (
    (filters.mode === null || job.mode === filters.mode) &&
    (filters.kind === null || job.kind === filters.kind) &&
    (filters.canton === null || job.canton === filters.canton) &&
    matchesSalary(job, filters.minSalary)
  );
}

export function countActiveFilters(filters: JobFilters): number {
  return Object.values(filters).filter((value) => value !== null).length;
}
