"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useDatabase, useIsHydrated } from "@/shared/storage/store";
import {
  countActiveFilters,
  matchesFilters,
  NO_FILTERS,
  type JobFilters,
} from "../filters";
import { isJobOpen, matchesQuery } from "../labels";
import { JobFiltersBar } from "./job-filters";
import { JobRow } from "./job-items";

// Vacantes publicadas y vigentes con búsqueda (desde el encabezado) y filtros; cada fila abre el detalle.
export function OpenJobsList({
  query = "",
  onClearQuery,
}: {
  readonly query?: string;
  readonly onClearQuery?: () => void;
}) {
  const db = useDatabase();
  const isHydrated = useIsHydrated();
  const [filters, setFilters] = useState<JobFilters>(NO_FILTERS);

  if (!isHydrated) {
    return (
      <div
        aria-busy="true"
        aria-label="Cargando vacantes"
        className="h-64 animate-pulse rounded-card bg-muted"
      />
    );
  }
  // La hora se lee solo en el navegador: durante el prerender no existe un "ahora" estable.
  const now = new Date();
  const jobs = db.jobs
    .filter((job) => isJobOpen(job, now) && matchesFilters(job, filters))
    .map((job) => ({
      job,
      company: db.companies.find((item) => item.id === job.companyId),
    }))
    .filter(({ job, company }) =>
      matchesQuery(job, company?.tradeName ?? company?.legalName ?? "", query),
    );
  const hasFilters = countActiveFilters(filters) > 0;

  return (
    <div className="grid grid-cols-1 gap-x-12 gap-y-3 lg:grid-cols-[13rem_1fr] lg:items-start">
      <div className="min-w-0 lg:sticky lg:top-24">
        <JobFiltersBar
          filters={filters}
          basicSalary={db.settings.basicSalary}
          onChange={setFilters}
        />
      </div>
      <div className="min-w-0">
        <p className="text-muted-foreground" aria-live="polite">
          {jobs.length === 1 ? "1 vacante" : `${jobs.length} vacantes`}
        </p>
        {jobs.length === 0 ? (
          <div className="mt-3 space-y-4 rounded-card bg-muted p-6">
            <p>
              {hasFilters || query.trim()
                ? "Ninguna vacante coincide con tu búsqueda. Quita un filtro o prueba con otra palabra, por ejemplo la carrera o el cantón."
                : "No hay vacantes abiertas por ahora. Vuelve pronto."}
            </p>
            <div className="flex flex-wrap gap-3">
              {hasFilters && (
                <Button variant="outline" onClick={() => setFilters(NO_FILTERS)}>
                  Quitar filtros
                </Button>
              )}
              {query.trim() && onClearQuery && (
                <Button variant="outline" onClick={onClearQuery}>
                  Limpiar búsqueda
                </Button>
              )}
            </div>
          </div>
        ) : (
          <ul className="divide-y">
            {jobs.map(({ job, company }) => (
              <JobRow key={job.id} job={job} company={company} now={now} />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
