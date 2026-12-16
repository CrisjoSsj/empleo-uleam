"use client";

import Image from "next/image";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Job, JobStatus } from "@/shared/domain/types";
import { formatDate } from "@/shared/format";
import type { Database } from "@/shared/storage/database";
import { useDatabase, useIsHydrated } from "@/shared/storage/store";
import { PageBody, PageHero, Section } from "@/shared/ui/page-shell";
import { SkillLevel } from "@/shared/ui/skill-level";
import { sectorPhoto } from "@/features/company/sector-photo";
import { CompanyLogo } from "@/features/company/ui/company-logo";
import { findCurrentApplication } from "@/features/applications/domain";
import { ApplyPanel } from "@/features/applications/ui/apply-panel";
import { useSession, type SessionState } from "@/features/auth/session";
import { CandidateJobMatch } from "@/features/matching/ui/match-result";
import { KIND_LABEL, MODE_LABEL, hasJobOpened, isJobOpen, salaryLabel } from "../labels";
import { companyName } from "./job-items";

// Una vacante que aún no pasa la curaduría no se muestra al público (A.5).
const HIDDEN_STATUSES: readonly JobStatus[] = [
  "borrador",
  "en_revision",
  "observada",
  "rechazada",
];

export function JobDetailSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Cargando vacante"
      className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 pt-4 md:px-6 md:pt-6"
    >
      <div className="h-40 animate-pulse rounded-card bg-muted md:h-64" />
      <div className="h-10 w-2/3 animate-pulse rounded-control bg-muted" />
      <div className="h-48 animate-pulse rounded-card bg-muted" />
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
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-semibold">{children}</dd>
    </div>
  );
}

// Atajo del celular al panel de postulación, que queda al final; dice lo que la persona va a encontrar ahí.
function applyShortcut(db: Database, session: SessionState, job: Job, now: Date): string | null {
  if (session.status === "loading") return null;
  if (session.status === "authenticated") {
    if (session.user.role !== "candidato") return null;
    const current = findCurrentApplication(db, job.id, session.user.id);
    if (current && current.status !== "retirada") return "Ver tu postulación";
  }
  return isJobOpen(job, now) ? "Ir a postular" : null;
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
        <PageHero width="narrow" title="No encontramos esta vacante" />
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

  const shortcut = applyShortcut(db, session, job, now);
  const photo = sectorPhoto(company);

  return (
    <>
      <section className="mx-auto w-full max-w-6xl px-4 pt-4 md:px-6 md:pt-6">
        <Image
          src={photo.image}
          alt=""
          preload
          sizes="(min-width: 1152px) 1104px, 100vw"
          className="h-40 w-full rounded-card object-cover object-[50%_60%] md:h-64 dark:brightness-80"
        />
        <div className="md:flex md:items-end md:gap-6 md:pl-8">
          <CompanyLogo
            name={name}
            logoUrl={company?.logoUrl ?? null}
            size="lg"
            className="relative -mt-9 ml-4 ring-4 ring-background md:-mt-10 md:ml-0 md:size-28"
          />
          <p className="pt-3 text-lg text-muted-foreground md:pb-2">
            <span className="font-semibold text-foreground">{name}</span> · {KIND_LABEL[job.kind]}
          </p>
        </div>
        <h1 className="mt-3 max-w-4xl text-3xl leading-[1.12] font-bold wrap-anywhere md:mt-6 md:text-[2.75rem]">{job.title}</h1>
        <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5 border-y py-5 md:grid-cols-4">
          <Fact label="Salario">
            <span >{salaryLabel(job)}</span>
          </Fact>
          <Fact label="Lugar">
            {job.canton} · {MODE_LABEL[job.mode]}
          </Fact>
          <Fact label="Contrato">{job.contractType}</Fact>
          <Fact label="Cierra">{formatDate(job.closesAt)}</Fact>
        </dl>
        {shortcut && (
          <a href="#postulacion" className={cn(buttonVariants({ size: "lg" }), "mt-5 w-full lg:hidden")}>
            {shortcut}
          </a>
        )}
      </section>
      <PageBody>
        <div className="grid gap-x-16 gap-y-12 lg:grid-cols-[1fr_22rem] lg:items-start">
          <div className="space-y-12">
            <Section title="Qué harás">
              <p className="max-w-prose wrap-anywhere text-lg leading-relaxed">
                {job.description}
              </p>
            </Section>
            <Section title="Requisitos">
              <dl className="grid gap-5 sm:grid-cols-2">
                <Fact label="Carreras">{job.careers.join(", ")}</Fact>
                <Fact label="Formación mínima">{job.minEducation}</Fact>
                <Fact label="Experiencia">{job.minExperience}</Fact>
                <Fact label="Plazas">{job.openings}</Fact>
              </dl>
              {job.skills.length > 0 && (
                <ul className="divide-y border-y">
                  {job.skills.map((skill) => (
                    <li
                      key={skill.skill}
                      className="grid grid-cols-[1fr_auto] items-center gap-x-4 py-3.5 sm:grid-cols-[1fr_9rem_7rem]"
                    >
                      <span className="text-lg font-semibold">{skill.skill}</span>
                      <SkillLevel level={skill.level} />
                      <span className="text-muted-foreground sm:text-right">
                        {skill.isMandatory ? "Obligatoria" : "Deseable"}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Section>
            {session.status === "authenticated" && session.user.role === "candidato" && (
              <Section title="Tus competencias">
                <CandidateJobMatch job={job} user={session.user} />
              </Section>
            )}
            <Section title="Condiciones">
              <dl className="grid gap-5 sm:grid-cols-3">
                <Fact label="Jornada">{job.schedule}</Fact>
                <Fact label="Área">{job.area}</Fact>
                {job.publishedAt && (
                  <Fact label="Publicada">{formatDate(job.publishedAt)}</Fact>
                )}
              </dl>
            </Section>
          </div>
          <div id="postulacion" className="scroll-mt-20 rounded-card bg-muted p-5 md:p-6 lg:sticky lg:top-24">
            <Section title="Postulación">
              <ApplyPanel job={job} now={now} />
            </Section>
          </div>
        </div>
      </PageBody>
    </>
  );
}
