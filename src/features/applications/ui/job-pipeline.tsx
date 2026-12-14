"use client";

import { useState } from "react";
import Link from "next/link";
import { RequireRole } from "@/features/auth/session";
import { JobPublicationStatus } from "@/features/jobs/ui/job-publication-status";
import { buttonVariants } from "@/components/ui/button";
import type { ApplicationStatus, User } from "@/shared/domain/types";
import { canCompanyPublishJobs } from "@/shared/domain/workflows";
import { formatRelative } from "@/shared/format";
import { useDatabase, useIsHydrated } from "@/shared/storage/store";
import { PageBody, PageHero, Section } from "@/shared/ui/page-shell";
import {
  APPLICATION_STATUS,
  JOB_STATUS,
  StatusBadge,
} from "@/shared/ui/status";
import { cn } from "@/lib/utils";

// Orden del embudo (A.7) para el conteo por estado.
const FUNNEL: readonly ApplicationStatus[] = [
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

export function NotYourJob() {
  return (
    <>
      <PageHero size="compact" title="No encontramos esta vacante" />
      <PageBody width="narrow">
        <p className="text-lg">
          No está entre las vacantes de tu empresa o el enlace está incompleto.
        </p>
        <Link href="/empresa" className={buttonVariants({ size: "lg" })}>
          Volver a mis vacantes
        </Link>
      </PageBody>
    </>
  );
}

// Vista por vacante: cuántas postulaciones hay en cada estado y acceso a cada una.
export function JobPipeline({
  jobId,
  user,
}: {
  readonly jobId: string;
  readonly user: User;
}) {
  const db = useDatabase();
  const isHydrated = useIsHydrated();
  const [filter, setFilter] = useState<ApplicationStatus | null>(null);
  if (!isHydrated)
    return (
      <div
        aria-busy="true"
        aria-label="Cargando postulaciones"
        className="h-64 animate-pulse rounded-card bg-muted"
      />
    );

  const job = db.jobs.find((item) => item.id === jobId);
  const company = db.companies.find((item) => item.id === job?.companyId);
  if (!job || company?.ownerUserId !== user.id) return <NotYourJob />;

  const now = new Date();
  const applications = db.applications
    .filter((item) => item.jobId === job.id)
    .toSorted((a, b) => b.createdAt.localeCompare(a.createdAt));
  const counts = FUNNEL.map((status) => ({
    status,
    count: applications.filter((item) => item.status === status).length,
  })).filter(({ count }) => count > 0);
  const hired = applications.filter(
    (item) => item.status === "contratada",
  ).length;
  const visible = filter
    ? applications.filter((item) => item.status === filter)
    : applications;

  return (
    <>
      <PageHero
        size="compact"
        title={<span className="wrap-anywhere">{job.title}</span>}
        subtitle={`${hired} de ${job.openings} ${job.openings === 1 ? "plaza cubierta" : "plazas cubiertas"} · ${applications.length} ${applications.length === 1 ? "postulación" : "postulaciones"}`}
      >
        <StatusBadge meta={JOB_STATUS[job.status]} className="bg-white/90" />
      </PageHero>
      <PageBody>
        <JobPublicationStatus job={job} canManage={canCompanyPublishJobs(company.status)} />
        {applications.length === 0 ? (
          <p className="rounded-card bg-muted p-6 text-muted-foreground">
            Aún no recibes postulaciones para esta vacante. Te mostraremos aquí
            cada candidato que se postule.
          </p>
        ) : (
          <>
            <Section title="Por estado" index={0}>
              <div
                className="flex flex-wrap gap-2"
                role="group"
                aria-label="Filtrar por estado"
              >
                {[{ status: null, count: applications.length }, ...counts].map(
                  ({ status, count }) => (
                    <button
                      key={status ?? "todas"}
                      type="button"
                      aria-pressed={filter === status}
                      onClick={() => setFilter(status)}
                      className={cn(
                        "pressable inline-flex h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium tabular-nums",
                        filter === status
                          ? "border-primary bg-primary text-primary-foreground"
                          : "bg-card hover:bg-muted",
                      )}
                    >
                      {status ? APPLICATION_STATUS[status].label : "Todas"}
                      <span aria-hidden="true">·</span>
                      {count}
                    </button>
                  ),
                )}
              </div>
            </Section>
            <Section title="Postulaciones" index={1}>
              <ul className="divide-y overflow-hidden rounded-card border bg-card">
                {visible.map((application) => {
                  const candidate = db.users.find(
                    (item) => item.id === application.candidateUserId,
                  );
                  const profile = db.candidates.find(
                    (item) => item.userId === application.candidateUserId,
                  );
                  return (
                    <li key={application.id}>
                      <Link
                        href={`/empresa/postulaciones/${application.id}`}
                        className="pressable flex flex-wrap items-center justify-between gap-3 p-4 hover:bg-muted/60 md:px-5"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold">
                            {candidate
                              ? `${candidate.firstNames} ${candidate.lastNames}`
                              : "Candidato"}
                          </span>
                          <span className="block text-sm text-muted-foreground">
                            {profile?.career || "Sin carrera registrada"} ·
                            Postuló {formatRelative(application.createdAt, now)}
                          </span>
                        </span>
                        <StatusBadge
                          meta={APPLICATION_STATUS[application.status]}
                        />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </Section>
          </>
        )}
      </PageBody>
    </>
  );
}

// Punto de entrada de la ruta: protege por rol en el cliente (la página de servidor no puede pasar funciones).
export function JobPipelineScreen({ jobId }: { readonly jobId: string }) {
  return <RequireRole role="empresa">{(user) => <JobPipeline jobId={jobId} user={user} />}</RequireRole>;
}
