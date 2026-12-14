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
import { CompanyLogo } from "@/features/company/ui/company-logo";
import { isJobOpen } from "@/features/jobs/labels";
import { JobCard, jobHref } from "@/features/jobs/ui/job-items";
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
          <Section title="Tu perfil" index={0}>
            {profile ? (
              <div className="space-y-5 rounded-card border bg-card p-5">
                <ProfileProgress completion={completion} />
                <Link href="/candidato/perfil" className={buttonVariants({ size: "lg" })}>
                  {completion.isComplete ? "Editar perfil" : "Completar perfil"}
                </Link>
              </div>
            ) : (
              <div className="space-y-4 rounded-card bg-muted p-6">
                <p className="text-muted-foreground">
                  Aún no creas tu perfil. Con tus datos, formación y competencias las empresas pueden conocerte y postulas más
                  rápido.
                </p>
                <Link href="/candidato/perfil" className={buttonVariants({ size: "lg" })}>
                  Completar perfil
                </Link>
              </div>
            )}
          </Section>
        )}

        {!isSearching && profile?.career && forCareer.length > 0 && (
          <Section title={`Para ${profile.career}`} index={1}>
            <ul className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] md:mx-0 md:scroll-px-0 md:px-0">
              {forCareer.map((job) => (
                <JobCard key={job.id} job={job} company={db.companies.find((item) => item.id === job.companyId)} />
              ))}
            </ul>
          </Section>
        )}

        {!isSearching && (
          <Section title="Tus postulaciones" index={2}>
            {applications.length === 0 ? (
              <p className="rounded-card bg-muted p-6 text-muted-foreground">
                Aún no te postulas a ninguna vacante. Busca arriba o revisa las vacantes de tu carrera.
              </p>
            ) : (
              <ul className="divide-y overflow-hidden rounded-card border bg-card">
                {applications.map((application) => {
                  const job = db.jobs.find((item) => item.id === application.jobId);
                  const company = db.companies.find((item) => item.id === job?.companyId);
                  const name = company?.tradeName || company?.legalName || "Empresa";
                  return (
                    <li key={application.id}>
                      <Link href={jobHref(application.jobId)} className="pressable flex gap-4 p-4 hover:bg-muted/60 md:px-5">
                        <CompanyLogo name={name} logoUrl={company?.logoUrl ?? null} />
                        <span className="min-w-0 flex-1 space-y-2">
                          <span className="block">
                            <span className="line-clamp-2 block font-semibold">{job?.title}</span>
                            <span className="block truncate text-sm text-muted-foreground">
                              {name} · Postulaste {formatRelative(application.createdAt, now)}
                            </span>
                          </span>
                          <StatusBadge meta={APPLICATION_STATUS[application.status]} />
                          {application.discardReason && (
                            <span className="block text-sm text-muted-foreground">Motivo: {application.discardReason}</span>
                          )}
                          {application.hire && !application.hire.confirmedAt && (
                            <span className="block text-sm font-medium text-primary">
                              La empresa registró tu contratación. Ábrela para confirmarla.
                            </span>
                          )}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Section>
        )}

        <Section title={isSearching ? "Resultados" : "Todas las vacantes"} index={3}>
          <OpenJobsList query={query} onClearQuery={() => setQuery("")} />
        </Section>
      </PageBody>
    </>
  );
}
