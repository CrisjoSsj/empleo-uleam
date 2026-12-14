"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { canEditCompany } from "@/features/company/domain";
import type { CompanyStatus, User } from "@/shared/domain/types";
import { canCompanyPublishJobs } from "@/shared/domain/workflows";
import { formatDate } from "@/shared/format";
import { useDatabase } from "@/shared/storage/store";
import { PageBody, PageHero, Section } from "@/shared/ui/page-shell";
import { COMPANY_STATUS, JOB_STATUS, StatusBadge } from "@/shared/ui/status";
import { cn } from "@/lib/utils";
import { CompanyLogo } from "./company-logo";

// A.18: qué significa cada estado para la empresa y qué puede hacer.
const STATUS_GUIDANCE: Readonly<Record<CompanyStatus, string>> = {
  pendiente: "Recibimos tu registro. La Unidad de Empleabilidad lo revisará en máximo 48 horas laborables.",
  en_revision: "Estamos verificando tu RUC, representante legal y documentos.",
  observada: "Encontramos datos por corregir. Revisa las observaciones y vuelve a enviar.",
  aprobada: "Tu empresa está verificada. Ya puedes publicar vacantes.",
  rechazada: "No pudimos aprobar el registro. Revisa el motivo; puedes escribir a la Unidad de Empleabilidad.",
  suspendida: "La cuenta está suspendida. Revisa el motivo y escribe a la Unidad de Empleabilidad.",
};

const STEPS = ["Registro enviado", "En revisión", "Aprobada"] as const;

function stepIndex(status: CompanyStatus): number {
  if (status === "aprobada") return 2;
  if (status === "en_revision" || status === "observada") return 1;
  return 0;
}

// Pasos de la verificación (fase 4 del SOP): la secuencia sí aporta información, por eso se numera.
function VerificationSteps({ status }: { readonly status: CompanyStatus }) {
  const current = stepIndex(status);
  return (
    <ol className="grid grid-cols-3 gap-2" aria-label="Pasos de la verificación">
      {STEPS.map((label, index) => {
        const isDone = index < current || status === "aprobada";
        const isCurrent = index === current && status !== "aprobada";
        return (
          <li key={label} className="space-y-2" aria-current={isCurrent ? "step" : undefined}>
            <span className={cn("block h-1.5 rounded-full", isDone ? "bg-success" : isCurrent ? "bg-info" : "bg-muted")} />
            <span className={cn("flex items-center gap-1 text-sm", isCurrent ? "font-semibold" : "text-muted-foreground")}>
              {isDone && <Check aria-hidden="true" className="size-4 text-success" />}
              {label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export function CompanyHome({ user }: { readonly user: User }) {
  const db = useDatabase();
  const company = db.companies.find((item) => item.ownerUserId === user.id);
  const jobs = company ? db.jobs.filter((job) => job.companyId === company.id) : [];
  const lastReview = company?.reviews.at(-1);
  const name = company?.tradeName || company?.legalName || "Tu empresa";

  return (
    <>
      <PageHero
        title={
          <span className="flex items-center gap-4">
            {company && <CompanyLogo name={name} logoUrl={company.logoUrl} size="lg" />}
            <span>{name}</span>
          </span>
        }
        subtitle={company ? `RUC ${company.ruc} · ${company.canton}` : "Registra tu empresa para publicar vacantes."}
      />
      <PageBody>
        <Section title="Verificación" index={0}>
          {company ? (
            <div className="space-y-5 rounded-card border bg-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <StatusBadge meta={COMPANY_STATUS[company.status]} />
                {company.submittedAt && (
                  <span className="text-sm text-muted-foreground">Enviado el {formatDate(company.submittedAt)}</span>
                )}
              </div>
              {company.status !== "rechazada" && company.status !== "suspendida" && (
                <VerificationSteps status={company.status} />
              )}
              <p className="text-lg">{STATUS_GUIDANCE[company.status]}</p>
              {lastReview && lastReview.decision !== "aprobada" && (
                <p className="text-muted-foreground">
                  Motivo ({formatDate(lastReview.decidedAt)}): {lastReview.reason}
                </p>
              )}
              {canEditCompany(company) && (
                <Link href="/empresa/registro" className={buttonVariants({ size: "lg" })}>
                  Corregir y reenviar
                </Link>
              )}
              {!canCompanyPublishJobs(company.status) && (
                <p className="text-muted-foreground">Publicar vacantes se habilita cuando la empresa esté aprobada.</p>
              )}
            </div>
          ) : (
            <div className="space-y-4 rounded-card bg-muted p-6">
              <p className="text-muted-foreground">
                Aún no registras los datos de tu empresa. Necesitamos el RUC, el representante legal y los documentos de
                verificación.
              </p>
              <Link href="/empresa/registro" className={buttonVariants({ size: "lg" })}>
                Registrar mi empresa
              </Link>
            </div>
          )}
        </Section>

        {company && canCompanyPublishJobs(company.status) && (
          <Section title="Tus vacantes" index={1}>
            <Link href="/empresa/vacantes/nueva" className={buttonVariants()}>Nueva vacante</Link>
            {jobs.length === 0 ? (
              <p className="rounded-card bg-muted p-6 text-muted-foreground">Todavía no publicas vacantes.</p>
            ) : (
              <ul className="divide-y overflow-hidden rounded-card border bg-card">
                {jobs.toSorted((left, right) => right.createdAt.localeCompare(left.createdAt)).map((job) => {
                  const count = db.applications.filter((item) => item.jobId === job.id).length;
                  return (
                    <li key={job.id}>
                      <Link
                        href={`/empresa/vacantes/${job.id}`}
                        className="pressable flex flex-wrap items-center justify-between gap-3 p-4 hover:bg-muted/60 md:px-5"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="line-clamp-2 block wrap-anywhere font-semibold">{job.title}</span>
                          <span className="block text-sm text-muted-foreground tabular-nums">
                            {count === 1 ? "1 postulación" : `${count} postulaciones`}
                          </span>
                        </span>
                        <StatusBadge meta={JOB_STATUS[job.status]} />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Section>
        )}
      </PageBody>
    </>
  );
}
