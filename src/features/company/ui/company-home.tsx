"use client";

import Link from "next/link";
import { Check, ChevronRight, Plus } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { MODE_LABEL } from "@/features/jobs/labels";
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
            <span className={cn("block h-1.5 rounded-full", isDone ? "bg-primary/45" : isCurrent ? "bg-primary" : "bg-border")} />
            <span className={cn("flex items-center gap-1", isCurrent ? "font-semibold" : "text-muted-foreground")}>
              {isDone && <Check aria-hidden="true" className="size-4 shrink-0 text-primary" />}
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

  const canPublish = company !== undefined && canCompanyPublishJobs(company.status);

  return (
    <>
      <PageHero
        title={name}
        subtitle={
          company ? (
            <span className="flex flex-wrap items-center gap-x-3 gap-y-2">
              RUC {company.ruc} · {company.canton}
              {canPublish && <StatusBadge meta={COMPANY_STATUS[company.status]} />}
            </span>
          ) : (
            "Registra tu empresa para publicar vacantes."
          )
        }
        leading={company && <CompanyLogo name={name} logoUrl={company.logoUrl} size="lg" />}
        action={
          canPublish && (
            <Link href="/empresa/vacantes/nueva" className={buttonVariants({ size: "lg" })}>
              <Plus aria-hidden="true" />
              Nueva vacante
            </Link>
          )
        }
      />
      <PageBody>
        {/* Con la empresa aprobada la verificación ya no pide nada: basta la etiqueta junto al RUC. */}
        {!canPublish && (
          <Section title="Verificación">
            {company ? (
              <div className="space-y-6 rounded-card bg-muted p-5 md:p-7">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <StatusBadge meta={COMPANY_STATUS[company.status]} />
                  {company.submittedAt && (
                    <span className="text-muted-foreground">Enviado el {formatDate(company.submittedAt)}</span>
                  )}
                </div>
                {company.status !== "rechazada" && company.status !== "suspendida" && (
                  <VerificationSteps status={company.status} />
                )}
                <p className="max-w-prose text-lg">{STATUS_GUIDANCE[company.status]}</p>
                {lastReview && lastReview.decision !== "aprobada" && (
                  <p>
                    <span className="font-semibold">Motivo ({formatDate(lastReview.decidedAt)}):</span> {lastReview.reason}
                  </p>
                )}
                {canEditCompany(company) && (
                  <Link href="/empresa/registro" className={buttonVariants({ size: "lg" })}>
                    Corregir y reenviar
                  </Link>
                )}
                <p className="text-muted-foreground">Publicar vacantes se habilita cuando la empresa esté aprobada.</p>
              </div>
            ) : (
              <div className="space-y-5 rounded-card bg-muted p-5 md:p-7">
                <p className="max-w-prose text-lg">
                  Aún no registras los datos de tu empresa. Necesitamos el RUC, el representante legal y los documentos de
                  verificación.
                </p>
                <Link href="/empresa/registro" className={buttonVariants({ size: "lg" })}>
                  Registrar mi empresa
                </Link>
              </div>
            )}
          </Section>
        )}

        {canPublish && (
          <Section title="Tus vacantes">
            {jobs.length === 0 ? (
              <p className="rounded-card bg-muted p-6">Todavía no publicas vacantes.</p>
            ) : (
              <ul className="divide-y border-y">
                {jobs.toSorted((left, right) => right.createdAt.localeCompare(left.createdAt)).map((job) => {
                  const applications = db.applications.filter((item) => item.jobId === job.id);
                  const unread = applications.filter((item) => item.status === "enviada").length;
                  return (
                    <li key={job.id}>
                      <Link
                        href={`/empresa/vacantes/${job.id}`}
                        className="group pressable -mx-3 grid grid-cols-[1fr_auto] items-center gap-x-5 gap-y-2 rounded-card px-3 py-5 hover:bg-muted md:grid-cols-[4.5rem_1fr_9rem_1.25rem]"
                      >
                        <span className="order-2 text-right md:order-none md:text-left">
                          <span className="block text-3xl leading-none font-bold">{applications.length}</span>
                          <span className="block text-sm text-muted-foreground">{applications.length === 1 ? "postulación" : "postulaciones"}</span>
                        </span>
                        <span className="min-w-0 md:pl-4">
                          <span className="line-clamp-2 text-lg leading-snug font-semibold wrap-anywhere underline-offset-4 group-hover:underline">{job.title}</span>
                          <span className="block text-muted-foreground">
                            {job.canton} · {MODE_LABEL[job.mode]} · Cierra el {formatDate(job.closesAt)}
                          </span>
                          {unread > 0 && (
                            <span className="block font-semibold text-primary">
                              {unread === 1 ? "1 sin revisar" : `${unread} sin revisar`}
                            </span>
                          )}
                        </span>
                        <span className="order-3 col-span-2 md:order-none md:col-span-1 md:justify-self-end">
                          <StatusBadge meta={JOB_STATUS[job.status]} />
                        </span>
                        <ChevronRight aria-hidden="true" className="hidden size-5 text-muted-foreground md:block" />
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
