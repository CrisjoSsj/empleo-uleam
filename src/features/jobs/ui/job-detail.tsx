"use client";

import Link from "next/link";
import { Banknote, CalendarDays, MapPin } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { JobStatus } from "@/shared/domain/types";
import { formatDate } from "@/shared/format";
import { useDatabase, useIsHydrated } from "@/shared/storage/store";
import { PageBody, PageHero, Section } from "@/shared/ui/page-shell";
import { CompanyLogo } from "@/features/company/ui/company-logo";
import { ApplyPanel } from "@/features/applications/ui/apply-panel";
import { useSession } from "@/features/auth/session";
import { CandidateJobMatch } from "@/features/matching/ui/match-result";
import { KIND_LABEL, MODE_LABEL, hasJobOpened, salaryLabel } from "../labels";
import { companyName } from "./job-items";

// Una vacante que aún no pasa la curaduría no se muestra al público (A.5).
const HIDDEN_STATUSES: readonly JobStatus[] = [
  "borrador",
  "en_revision",
  "observada",
  "rechazada",
];

const SKILL_LEVEL = {
  basico: "básico",
  intermedio: "intermedio",
  avanzado: "avanzado",
} as const;

export function JobDetailSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Cargando vacante"
      className="flex flex-1 flex-col"
    >
      <PageHero
        title={
          <span className="inline-block h-9 w-2/3 animate-pulse rounded-control bg-white/20" />
        }
      />
      <PageBody>
        <div className="h-48 animate-pulse rounded-card bg-muted" />
      </PageBody>
    </div>
  );
}

function Fact({
  label,
  children,
}: {
  readonly label: string;
  readonly children: React.ReactNode;
}) {
  return (
    <div className="space-y-0.5">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="font-medium">{children}</dd>
    </div>
  );
}

export function JobDetail({ jobId }: { readonly jobId: string }) {
  const db = useDatabase();
  const session = useSession();
  const isHydrated = useIsHydrated();
  if (!isHydrated) return <JobDetailSkeleton />;

  const now = new Date();
  const job = db.jobs.find((item) => item.id === jobId);
  if (!job || HIDDEN_STATUSES.includes(job.status) || !hasJobOpened(job, now)) {
    return (
      <>
        <PageHero size="compact" title="No encontramos esta vacante" />
        <PageBody width="narrow">
          <p className="text-lg">
            Puede que el enlace esté incompleto o que la empresa ya no la
            publique.
          </p>
          <Link href="/" className={buttonVariants({ size: "lg" })}>
            Ver vacantes abiertas
          </Link>
        </PageBody>
      </>
    );
  }

  const company = db.companies.find((item) => item.id === job.companyId);
  const name = companyName(company);

  return (
    <>
      <PageHero
        title={<span className="wrap-anywhere">{job.title}</span>}
        subtitle={
          <span className="flex items-center gap-3">
            <CompanyLogo name={name} logoUrl={company?.logoUrl ?? null} />
            <span>
              {name} · {KIND_LABEL[job.kind]}
            </span>
          </span>
        }
      >
        <ul className="flex flex-wrap gap-2 text-sm">
          <li className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1.5">
            <MapPin aria-hidden="true" className="size-4" />
            {job.canton} · {MODE_LABEL[job.mode]}
          </li>
          <li className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1.5 tabular-nums">
            <Banknote aria-hidden="true" className="size-4" />
            {salaryLabel(job)}
          </li>
          <li className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1.5">
            <CalendarDays aria-hidden="true" className="size-4" />
            Cierra el {formatDate(job.closesAt)}
          </li>
        </ul>
        {/* En el celular el panel de postulación queda al final; este atajo evita recorrer toda la vacante. */}
        <a href="#postulacion" className={cn(buttonVariants({ size: "lg" }), "mt-5 w-full md:hidden")}>
          Ir a postular
        </a>
      </PageHero>
      <PageBody>
        <div className="grid gap-10 md:grid-cols-[1fr_20rem] md:items-start">
          <div className="space-y-10">
            <Section title="Qué harás" index={0}>
              <p className="max-w-prose wrap-anywhere text-lg leading-relaxed">
                {job.description}
              </p>
            </Section>
            <Section title="Requisitos" index={1}>
              <dl className="grid gap-4 sm:grid-cols-2">
                <Fact label="Carreras">{job.careers.join(", ")}</Fact>
                <Fact label="Formación mínima">{job.minEducation}</Fact>
                <Fact label="Experiencia">{job.minExperience}</Fact>
                <Fact label="Plazas">{job.openings}</Fact>
              </dl>
              <ul className="divide-y rounded-card border bg-card">
                {job.skills.map((skill) => (
                  <li
                    key={skill.skill}
                    className="flex items-center justify-between gap-3 p-4"
                  >
                    <span>
                      <span className="block font-medium">{skill.skill}</span>
                      <span className="text-sm text-muted-foreground">
                        Nivel {SKILL_LEVEL[skill.level]}
                      </span>
                    </span>
                    <span className="text-sm text-muted-foreground">
                      {skill.isMandatory ? "Obligatoria" : "Deseable"}
                    </span>
                  </li>
                ))}
              </ul>
            </Section>
            {session.status === "authenticated" && session.user.role === "candidato" && (
              <Section title="Tus competencias" index={2}>
                <CandidateJobMatch job={job} user={session.user} />
              </Section>
            )}
            <Section title="Condiciones" index={2}>
              <dl className="grid gap-4 sm:grid-cols-2">
                <Fact label="Contrato">{job.contractType}</Fact>
                <Fact label="Jornada">{job.schedule}</Fact>
                <Fact label="Área">{job.area}</Fact>
                {job.publishedAt && (
                  <Fact label="Publicada">{formatDate(job.publishedAt)}</Fact>
                )}
              </dl>
            </Section>
          </div>
          <div id="postulacion" className="scroll-mt-6 md:sticky md:top-20">
            <Section title="Postulación" index={1}>
              <ApplyPanel job={job} now={now} />
            </Section>
          </div>
        </div>
      </PageBody>
    </>
  );
}
