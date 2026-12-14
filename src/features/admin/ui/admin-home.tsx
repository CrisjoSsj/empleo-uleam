"use client";

import { useRef, useState } from "react";
import { Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CompanyReviewPanel } from "@/features/company/ui/company-review-panel";
import { JobCuration } from "@/features/jobs/ui/job-curation";
import type { User } from "@/shared/domain/types";
import { cn } from "@/lib/utils";
import { CompanyLogo } from "@/features/company/ui/company-logo";
import { hoursBetween } from "@/shared/format";
import { useDatabase } from "@/shared/storage/store";
import { PageBody, PageHero, Section } from "@/shared/ui/page-shell";
import { COMPANY_STATUS, JOB_STATUS, StatusBadge } from "@/shared/ui/status";

const REVIEW_STATES = new Set(["pendiente", "en_revision"]);
const URGENT_HOURS = 12;

// Plazo de la fase 4 del SOP: horas restantes de las 48 laborables (aproximado en horas corridas).
function Deadline({ submittedAt, limitHours, now }: { readonly submittedAt: string | null; readonly limitHours: number; readonly now: Date }) {
  if (!submittedAt) return null;
  const remaining = limitHours - hoursBetween(submittedAt, now);
  const isLate = remaining < 0;
  const isUrgent = !isLate && remaining <= URGENT_HOURS;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-sm font-medium tabular-nums",
        isLate ? "bg-destructive/10 text-destructive" : isUrgent ? "bg-warning/15 text-warning" : "bg-muted text-muted-foreground",
      )}
    >
      <Clock aria-hidden="true" className="size-4" />
      {isLate ? `Plazo vencido hace ${-remaining} h` : `Quedan ${remaining} h de ${limitHours} h`}
    </span>
  );
}

export function AdminHome({ user }: { readonly user: User }) {
  const db = useDatabase();
  const [openId, setOpenId] = useState<string | null>(null);
  const [openJob, setOpenJob] = useState<string | null>(null);
  const [jobNotice, setJobNotice] = useState("");
  const jobStatus = useRef<HTMLParagraphElement>(null);
  const now = new Date();
  const companiesToReview = db.companies.filter((company) => REVIEW_STATES.has(company.status));
  const jobsToReview = db.jobs.filter((job) => job.status === "en_revision");

  return (
    <>
      <PageHero
        title="Pendientes de la Unidad de Empleabilidad"
        subtitle={`${companiesToReview.length} ${companiesToReview.length === 1 ? "empresa" : "empresas"} y ${jobsToReview.length} ${jobsToReview.length === 1 ? "vacante esperan" : "vacantes esperan"} revisión.`}
      />
      <PageBody>
        <Section title="Empresas por verificar" index={0}>
          {companiesToReview.length === 0 ? (
            <p className="rounded-card bg-muted p-6 text-muted-foreground">No hay empresas esperando verificación.</p>
          ) : (
            <ul className="divide-y overflow-hidden rounded-card border bg-card">
              {companiesToReview.map((company) => (
                <li key={company.id}>
                  <div className="flex flex-wrap items-center gap-4 p-4 md:px-5">
                    <CompanyLogo name={company.tradeName || company.legalName} logoUrl={company.logoUrl} />
                    <span className="min-w-0 flex-1 space-y-1">
                      <span className="block truncate font-semibold">{company.legalName}</span>
                      <span className="block text-sm text-muted-foreground tabular-nums">RUC {company.ruc}</span>
                      <Deadline submittedAt={company.submittedAt} limitHours={db.settings.companyReviewHours} now={now} />
                    </span>
                    <StatusBadge meta={COMPANY_STATUS[company.status]} />
                    <Button
                      variant="outline"
                      aria-label={`${openId === company.id ? "Cerrar" : "Revisar"} ${company.legalName}`}
                      aria-expanded={openId === company.id}
                      aria-controls={`revision-${company.id}`}
                      onClick={() => setOpenId(openId === company.id ? null : company.id)}
                    >
                      {openId === company.id ? "Cerrar" : "Revisar"}
                    </Button>
                  </div>
                  {openId === company.id && (
                    <div id={`revision-${company.id}`}>
                      <CompanyReviewPanel company={company} admin={user} />
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="Vacantes en curaduría" index={1}>
          <p ref={jobStatus} role="status" tabIndex={-1} className={jobNotice ? "rounded-card border bg-card p-4 font-medium" : "sr-only"}>{jobNotice}</p>
          {jobsToReview.length === 0 ? (
            <p className="rounded-card bg-muted p-6 text-muted-foreground">No hay vacantes esperando curaduría.</p>
          ) : (
            <ul className="divide-y overflow-hidden rounded-card border bg-card">
              {jobsToReview.map((job) => {
                const company = db.companies.find((item) => item.id === job.companyId);
                const name = company?.tradeName || company?.legalName || "Empresa";
                return (
                  <li key={job.id}>
                    <div className="flex flex-wrap items-center gap-4 p-4 md:px-5">
                      <CompanyLogo name={name} logoUrl={company?.logoUrl ?? null} />
                      <span className="min-w-0 flex-1">
                        <span className="block wrap-anywhere font-semibold">{job.title}</span>
                        <span className="block truncate text-sm text-muted-foreground">{name}</span>
                      </span>
                      <StatusBadge meta={JOB_STATUS[job.status]} />
                      <Button type="button" variant="outline" aria-expanded={openJob === job.id} aria-controls={openJob === job.id ? `curaduria-${job.id}` : undefined}
                        aria-label={`${openJob === job.id ? "Cerrar revisión de" : "Revisar vacante:"} ${job.title}`}
                        onClick={() => { setOpenJob(openJob === job.id ? null : job.id); setJobNotice(""); }}>
                        {openJob === job.id ? "Cerrar" : "Revisar vacante"}
                      </Button>
                    </div>
                    {openJob === job.id && <div id={`curaduria-${job.id}`}>
                      <JobCuration job={job} onSuccess={(notice) => {
                        setOpenJob(null);
                        setJobNotice(notice);
                        requestAnimationFrame(() => jobStatus.current?.focus());
                      }} />
                    </div>}
                  </li>
                );
              })}
            </ul>
          )}
        </Section>
      </PageBody>
    </>
  );
}
