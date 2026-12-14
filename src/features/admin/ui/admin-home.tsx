"use client";

import { useRef, useState } from "react";
import { Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { verificationDeadline } from "@/features/candidate/certificates";
import { CertificateReview } from "@/features/candidate/ui/certificate-review";
import { CompanyReviewPanel } from "@/features/company/ui/company-review-panel";
import { JobCuration } from "@/features/jobs/ui/job-curation";
import type { User } from "@/shared/domain/types";
import { cn } from "@/lib/utils";
import { CompanyLogo } from "@/features/company/ui/company-logo";
import { formatDateTime, formatEcuadorDate, hoursBetween } from "@/shared/format";
import { useDatabase } from "@/shared/storage/store";
import { PageBody, PageHero, Section } from "@/shared/ui/page-shell";
import { CERTIFICATE_STATUS, COMPANY_STATUS, JOB_STATUS, StatusBadge } from "@/shared/ui/status";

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
  const [openCertificate, setOpenCertificate] = useState<string | null>(null);
  const [certificateNotice, setCertificateNotice] = useState("");
  const certificateStatus = useRef<HTMLParagraphElement>(null);
  const now = new Date();
  const companiesToReview = db.companies.filter((company) => REVIEW_STATES.has(company.status));
  const jobsToReview = db.jobs.filter((job) => job.status === "en_revision");
  // Fase 4 del SOP: certificados en verificación, primero los de plazo más cercano.
  const certificatesToReview = db.candidates
    .flatMap((profile) =>
      profile.certificates
        .filter((certificate) => certificate.verification.status === "en_verificacion")
        .map((certificate) => ({ userId: profile.userId, certificate })),
    )
    .sort((a, b) => a.certificate.verification.dueAt.localeCompare(b.certificate.verification.dueAt));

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

        <Section title="Certificados por verificar" index={2}>
          <p ref={certificateStatus} role="status" tabIndex={-1} className={certificateNotice ? "rounded-card border bg-card p-4 font-medium" : "sr-only"}>{certificateNotice}</p>
          {certificatesToReview.length === 0 ? (
            <p className="rounded-card bg-muted p-6 text-muted-foreground">No hay certificados esperando verificación.</p>
          ) : (
            <ul className="divide-y overflow-hidden rounded-card border bg-card">
              {certificatesToReview.map(({ userId, certificate }) => {
                const candidate = db.users.find((item) => item.id === userId);
                const name = candidate ? `${candidate.firstNames} ${candidate.lastNames}` : "Candidato";
                const deadline = verificationDeadline(certificate, now);
                const isOpen = openCertificate === certificate.id;
                return (
                  <li key={certificate.id}>
                    <div className="flex flex-wrap items-center gap-4 p-4 md:px-5">
                      <span className="min-w-0 flex-1 space-y-1">
                        <span className="block wrap-anywhere font-semibold">{name}</span>
                        <span className="block wrap-anywhere text-sm text-muted-foreground">
                          {certificate.name} · Subido el {formatEcuadorDate(certificate.uploadedAt)}
                        </span>
                        {deadline && (
                          <span className={cn("block text-sm", deadline.isOverdue ? "font-medium text-destructive" : "text-muted-foreground")}>
                            {deadline.isOverdue ? "Plazo vencido el" : "Respuesta hasta el"} {formatDateTime(deadline.dueAt)}
                          </span>
                        )}
                      </span>
                      <StatusBadge meta={CERTIFICATE_STATUS[certificate.verification.status]} />
                      <Button type="button" variant="outline" aria-expanded={isOpen} aria-controls={isOpen ? `verificacion-${certificate.id}` : undefined}
                        aria-label={`${isOpen ? "Cerrar revisión de" : "Revisar certificado:"} ${certificate.name}, de ${name}`}
                        onClick={() => { setOpenCertificate(isOpen ? null : certificate.id); setCertificateNotice(""); }}>
                        {isOpen ? "Cerrar" : "Revisar certificado"}
                      </Button>
                    </div>
                    {isOpen && <div id={`verificacion-${certificate.id}`}>
                      <CertificateReview reviewer={user} candidateUserId={userId} certificate={certificate} now={now} onSuccess={(notice) => {
                        setOpenCertificate(null);
                        setCertificateNotice(`${notice} «${certificate.name}», de ${name}.`);
                        requestAnimationFrame(() => certificateStatus.current?.focus());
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
