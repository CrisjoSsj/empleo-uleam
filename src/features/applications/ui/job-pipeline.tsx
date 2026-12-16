"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { RequireRole } from "@/features/auth/session";
import { JobPublicationStatus } from "@/features/jobs/ui/job-publication-status";
import { buttonVariants } from "@/components/ui/button";
import type { ApplicationStatus, User } from "@/shared/domain/types";
import { canCompanyPublishJobs } from "@/shared/domain/workflows";
import { formatRelative } from "@/shared/format";
import { useDatabase, useIsHydrated } from "@/shared/storage/store";
import { Avatar } from "@/shared/ui/avatar";
import { PageBody, PageHero, Section } from "@/shared/ui/page-shell";
import {
  APPLICATION_STATUS,
  JOB_STATUS,
  StatusBadge,
} from "@/shared/ui/status";
import { cn } from "@/lib/utils";
import { STAGES } from "./stage-progress";

// Salidas del proceso: solo se ofrecen como filtro cuando hay alguna.
const EXITS = ["descartada", "retirada"] as const satisfies readonly ApplicationStatus[];

// Embudo de la vacante (A.7): cada etapa muestra cuántas personas tiene y, al tocarla, filtra la lista.
function StageFilter({
  counts,
  total,
  value,
  onChange,
}: {
  readonly counts: ReadonlyMap<ApplicationStatus, number>;
  readonly total: number;
  readonly value: ApplicationStatus | null;
  readonly onChange: (status: ApplicationStatus | null) => void;
}) {
  const stages: readonly (ApplicationStatus | null)[] = [null, ...STAGES, ...EXITS.filter((status) => counts.has(status))];
  return (
    <div
      role="group"
      aria-label="Filtrar por estado"
      className="-mx-4 flex snap-x scroll-px-4 gap-1 overflow-x-auto px-4 py-1 [scrollbar-width:none] md:mx-0 md:px-0.5"
    >
      {stages.map((status) => {
        const count = status ? (counts.get(status) ?? 0) : total;
        const isEmpty = count === 0;
        return (
          <button
            key={status ?? "todas"}
            type="button"
            aria-pressed={value === status}
            disabled={isEmpty}
            onClick={() => onChange(status)}
            className={cn(
              "pressable min-w-26 flex-1 snap-start rounded-control border border-transparent bg-muted px-3 py-2.5 text-left transition-colors",
              "aria-pressed:bg-brand aria-pressed:text-brand-foreground not-disabled:not-aria-pressed:hover:border-primary",
              isEmpty && "text-muted-foreground",
            )}
          >
            <span className="block text-2xl leading-tight font-bold">{count}</span>
            <span className="block text-sm whitespace-nowrap">{status ? APPLICATION_STATUS[status].label : "Todas"}</span>
          </button>
        );
      })}
    </div>
  );
}

export function NotYourJob() {
  return (
    <>
      <PageHero width="narrow" title="No encontramos esta vacante" />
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
  const counts = new Map<ApplicationStatus, number>();
  for (const { status } of applications) counts.set(status, (counts.get(status) ?? 0) + 1);
  const hired = applications.filter(
    (item) => item.status === "contratada",
  ).length;
  const visible = filter
    ? applications.filter((item) => item.status === filter)
    : applications;

  return (
    <>
      <PageHero
        title={job.title}
        subtitle={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span>
              {hired} de {job.openings} {job.openings === 1 ? "plaza cubierta" : "plazas cubiertas"}
            </span>
            <StatusBadge meta={JOB_STATUS[job.status]} />
          </span>
        }
      />
      <PageBody>
        <JobPublicationStatus job={job} canManage={canCompanyPublishJobs(company.status)} />
        {applications.length === 0 ? (
          <p className="rounded-card bg-muted p-6">
            Aún no recibes postulaciones para esta vacante. Te mostraremos aquí
            cada candidato que se postule.
          </p>
        ) : (
          <Section title="Postulaciones">
            <StageFilter counts={counts} total={applications.length} value={filter} onChange={setFilter} />
            <ul className="divide-y border-b">
              {visible.map((application) => {
                const candidate = db.users.find(
                  (item) => item.id === application.candidateUserId,
                );
                const profile = db.candidates.find(
                  (item) => item.userId === application.candidateUserId,
                );
                const name = candidate ? `${candidate.firstNames} ${candidate.lastNames}` : "Candidato";
                return (
                  <li key={application.id}>
                    <Link
                      href={`/empresa/postulaciones/${application.id}`}
                      className="group pressable -mx-3 grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-3 rounded-card px-3 py-5 hover:bg-muted md:grid-cols-[auto_1fr_auto_1.25rem] md:gap-x-5"
                    >
                      <Avatar name={name} />
                      <span className="min-w-0">
                        <span className="block text-lg leading-snug font-semibold underline-offset-4 group-hover:underline">{name}</span>
                        <span className="block text-muted-foreground">
                          {profile?.career || "Sin carrera registrada"} · Postuló {formatRelative(application.createdAt, now)}
                        </span>
                        {profile && profile.technicalSkills.length > 0 && (
                          <span className="block text-muted-foreground">
                            {profile.technicalSkills.map(({ skill }) => skill).join(", ")}
                          </span>
                        )}
                      </span>
                      <span className="col-start-2 md:col-start-3">
                        <StatusBadge meta={APPLICATION_STATUS[application.status]} />
                      </span>
                      <ChevronRight aria-hidden="true" className="hidden size-5 text-muted-foreground md:block" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Section>
        )}
      </PageBody>
    </>
  );
}

// Punto de entrada de la ruta: protege por rol en el cliente (la página de servidor no puede pasar funciones).
export function JobPipelineScreen({ jobId }: { readonly jobId: string }) {
  return <RequireRole role="empresa">{(user) => <JobPipeline jobId={jobId} user={user} />}</RequireRole>;
}
