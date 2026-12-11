import Link from "next/link";
import { Banknote, MapPin } from "lucide-react";
import type { Company, Job } from "@/shared/domain/types";
import { formatRelative } from "@/shared/format";
import { CompanyLogo } from "@/features/company/ui/company-logo";
import { KIND_LABEL, MODE_LABEL, salaryLabel } from "../labels";

interface JobItemProps {
  readonly job: Job;
  readonly company: Company | undefined;
  readonly now: Date;
}

export function companyName(company: Company | undefined): string {
  return company?.tradeName || company?.legalName || "Empresa";
}

export function jobHref(jobId: string): string {
  return `/vacantes/${jobId}`;
}

// Fila de vacante: logo grande a la izquierda, título en dos líneas y datos clave.
export function JobRow({ job, company, now }: JobItemProps) {
  return (
    <li>
      <Link href={jobHref(job.id)} className="pressable flex gap-4 p-4 hover:bg-muted/60 md:px-5">
        <CompanyLogo name={companyName(company)} logoUrl={company?.logoUrl ?? null} />
        <span className="min-w-0 flex-1 space-y-1">
          <span className="line-clamp-2 block text-lg leading-snug font-semibold">{job.title}</span>
          <span className="block truncate text-muted-foreground">
            {companyName(company)} · {KIND_LABEL[job.kind]}
          </span>
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <MapPin aria-hidden="true" className="size-4" />
              {job.canton} · {MODE_LABEL[job.mode]}
            </span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Banknote aria-hidden="true" className="size-4" />
              {salaryLabel(job)}
            </span>
            <span>Cierra {formatRelative(job.closesAt, now)}</span>
          </span>
        </span>
      </Link>
    </li>
  );
}

// Tarjeta para carruseles horizontales: la siguiente asoma para invitar a deslizar.
export function JobCard({ job, company }: Omit<JobItemProps, "now">) {
  return (
    <li className="w-[85%] shrink-0 snap-start sm:w-80">
      <Link
        href={jobHref(job.id)}
        className="pressable flex h-full flex-col gap-4 rounded-card border bg-card p-5 hover:border-primary/50"
      >
        <span className="flex items-center gap-3">
          <CompanyLogo name={companyName(company)} logoUrl={company?.logoUrl ?? null} />
          <span className="min-w-0">
            <span className="block truncate font-medium">{companyName(company)}</span>
            <span className="block text-sm text-muted-foreground">
              {job.canton} · {MODE_LABEL[job.mode]}
            </span>
          </span>
        </span>
        <span className="line-clamp-2 text-lg leading-snug font-semibold">{job.title}</span>
        <span className="mt-auto flex items-center justify-between gap-2 text-sm">
          <span className="rounded-full bg-accent px-3 py-1 font-medium text-accent-foreground tabular-nums">
            {salaryLabel(job)}
          </span>
          <span className="text-muted-foreground">{KIND_LABEL[job.kind]}</span>
        </span>
      </Link>
    </li>
  );
}
