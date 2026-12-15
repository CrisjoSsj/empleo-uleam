"use client";

import { useState } from "react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import type { User } from "@/shared/domain/types";
import { formatRelative } from "@/shared/format";
import { useDatabase } from "@/shared/storage/store";
import { PageBody, PageHero, Section } from "@/shared/ui/page-shell";
import { SearchField } from "@/shared/ui/search-field";
import { APPLICATION_STATUS, StatusBadge } from "@/shared/ui/status";
import { StageBar } from "@/features/applications/ui/stage-progress";
import { CompanyLogo } from "@/features/company/ui/company-logo";
import { isJobOpen } from "@/features/jobs/labels";
import { companyName, JobCard, jobHref } from "@/features/jobs/ui/job-items";
import { OpenJobsList } from "@/features/jobs/ui/open-jobs-list";
import { computeProfileCompletion } from "../domain";
import { ProfileProgress } from "./profile-progress";

export function CandidateHome({ user }: { readonly user: User }) {
  const db = useDatabase();
  const [query, setQuery] = useState("");
  const now = new Date();
  const profile = db.candidates.find((item) => item.userId === user.id);
  const completion = computeProfileCompletion(db, user.id, now);
  const isSearching = query.trim().length > 0;

  const forCareer = profile
    ? db.jobs.filter((job) => isJobOpen(job, now) && job.careers.includes(profile.career))
    : [];
  const applications = db.applications
    .filter((item) => item.candidateUserId === user.id)
    .toSorted((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <>
      <PageHero title="Encuentra tu próximo empleo" subtitle="Gratis para estudiantes y graduados ULEAM.">
        <SearchField value={query} onChange={setQuery} label="Buscar vacantes" placeholder="Cargo, empresa o cantón" />
      </PageHero>
      <PageBody>
        {!isSearching && (
          <section aria-label="Tu perfil" className="on-brand rounded-card p-5 md:p-7">
            {profile ? (
              <div className="grid gap-x-12 gap-y-5 md:grid-cols-[1fr_auto] md:items-center">
                <ProfileProgress completion={completion} />
                <Link href="/candidato/perfil" className={buttonVariants({ size: "lg" })}>
                  {completion.isComplete ? "Editar perfil" : "Completar perfil"}
                </Link>
              </div>
            ) : (
              <div className="grid gap-x-12 gap-y-5 md:grid-cols-[1fr_auto] md:items-center">
                <p className="max-w-prose text-lg">
                  Aún no creas tu perfil. Con tus datos, formación y competencias las empresas pueden conocerte y postulas más
                  rápido.
                </p>
                <Link href="/candidato/perfil" className={buttonVariants({ size: "lg" })}>
                  Completar perfil
                </Link>
              </div>
            )}
          </section>
        )}

        {!isSearching && (
          <Section title="Tus postulaciones">
            {applications.length === 0 ? (
              <p className="rounded-card bg-muted p-6">
                Aún no te postulas a ninguna vacante. Busca arriba o revisa las vacantes de tu carrera.
              </p>
            ) : (
              <ul className="divide-y border-y">
                {applications.map((application) => {
                  const job = db.jobs.find((item) => item.id === application.jobId);
                  const company = db.companies.find((item) => item.id === job?.companyId);
                  const name = companyName(company);
                  return (
                    <li key={application.id}>
                      <Link
                        href={jobHref(application.jobId)}
                        className="group pressable grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-3 py-5 md:grid-cols-[auto_1fr_18rem] md:gap-x-5"
                      >
                        <CompanyLogo name={name} logoUrl={company?.logoUrl ?? null} />
                        <span className="min-w-0">
                          <span className="line-clamp-2 text-lg leading-snug font-semibold underline-offset-4 group-hover:underline">{job?.title}</span>
                          <span className="block text-muted-foreground">
                            {name} · Postulaste {formatRelative(application.createdAt, now)}
                          </span>
                          {application.discardReason && (
                            <span className="block text-muted-foreground">Motivo: {application.discardReason}</span>
                          )}
                          {application.hire && !application.hire.confirmedAt && (
                            <span className="block font-medium text-primary">
                              La empresa registró tu contratación. Ábrela para confirmarla.
                            </span>
                          )}
                        </span>
                        <span className="col-span-2 space-y-2 md:col-span-1">
                          <StageBar status={application.status} />
                          <StatusBadge meta={APPLICATION_STATUS[application.status]} />
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Section>
        )}

        {!isSearching && profile?.career && forCareer.length > 0 && (
          <Section title={`Para ${profile.career}`}>
            <ul className="-mx-4 -my-2 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pt-2 pb-8 [scrollbar-width:none] md:-mx-6 md:scroll-px-6 md:gap-6 md:px-6">
              {forCareer.map((job) => (
                <JobCard key={job.id} job={job} company={db.companies.find((item) => item.id === job.companyId)} />
              ))}
            </ul>
          </Section>
        )}

        <Section title={isSearching ? "Resultados" : "Todas las vacantes"}>
          <OpenJobsList query={query} onClearQuery={() => setQuery("")} />
        </Section>
      </PageBody>
    </>
  );
}
