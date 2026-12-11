"use client";

import { useDatabase, useIsHydrated } from "@/shared/storage/store";
import { isJobOpen, matchesQuery } from "../labels";
import { JobRow } from "./job-items";

// Vacantes publicadas y vigentes (F4 agrega filtros, detalle y postulación).
export function OpenJobsList({ detailHref, query = "" }: { readonly detailHref: string; readonly query?: string }) {
  const db = useDatabase();
  const isHydrated = useIsHydrated();

  if (!isHydrated) {
    return <div aria-busy="true" aria-label="Cargando vacantes" className="h-64 animate-pulse rounded-card bg-muted" />;
  }
  // La hora se lee solo en el navegador: durante el prerender no existe un "ahora" estable.
  const now = new Date();
  const jobs = db.jobs
    .filter((job) => isJobOpen(job, now))
    .map((job) => ({ job, company: db.companies.find((item) => item.id === job.companyId) }))
    .filter(({ job, company }) => matchesQuery(job, company?.tradeName ?? company?.legalName ?? "", query));

  if (jobs.length === 0) {
    return (
      <p className="rounded-card bg-muted p-6 text-muted-foreground">
        {query.trim()
          ? `No encontramos vacantes para «${query.trim()}». Prueba con otra palabra, por ejemplo la carrera o el cantón.`
          : "No hay vacantes abiertas por ahora. Vuelve pronto."}
      </p>
    );
  }

  return (
    <ul className="divide-y overflow-hidden rounded-card border bg-card" aria-live="polite">
      {jobs.map(({ job, company }) => (
        <JobRow key={job.id} job={job} company={company} href={detailHref} now={now} />
      ))}
    </ul>
  );
}
