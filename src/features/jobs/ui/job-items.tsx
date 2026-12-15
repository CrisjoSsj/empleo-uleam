import Image from "next/image";
import Link from "next/link";
import { MapPin } from "lucide-react";
import type { Company, Job } from "@/shared/domain/types";
import { formatRelative } from "@/shared/format";
import { sectorPhoto } from "@/features/company/sector-photo";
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

// Fila de vacante: quién contrata, qué puesto y, a la derecha en pantallas anchas, cuánto paga y cuándo cierra.
export function JobRow({ job, company, now }: JobItemProps) {
  return (
    <li>
      <Link
        href={jobHref(job.id)}
        className="group pressable -mx-3 grid grid-cols-[auto_1fr] gap-x-4 rounded-card px-3 py-5 hover:bg-muted md:grid-cols-[auto_1fr_auto] md:gap-x-5"
      >
        <CompanyLogo name={companyName(company)} logoUrl={company?.logoUrl ?? null} />
        <span className="min-w-0 space-y-1">
          <span className="line-clamp-2 text-lg leading-snug font-semibold underline-offset-4 group-hover:underline">{job.title}</span>
          <span className="block truncate text-muted-foreground">
            {companyName(company)} · {KIND_LABEL[job.kind]}
          </span>
          <span className="flex items-center gap-1 text-muted-foreground">
            <MapPin aria-hidden="true" className="size-4 shrink-0" />
            {job.canton} · {MODE_LABEL[job.mode]}
          </span>
        </span>
        <span className="col-start-2 flex flex-wrap items-baseline justify-between gap-x-4 pt-2 md:col-start-3 md:flex-col md:items-end md:justify-start md:gap-y-1 md:pt-0">
          <span className="text-lg font-semibold">{salaryLabel(job)}</span>
          <span className="text-sm text-muted-foreground">Cierra {formatRelative(job.closesAt, now)}</span>
        </span>
      </Link>
    </li>
  );
}

// Tarjeta con la foto del sector para las filas horizontales: la siguiente asoma para invitar a deslizar.
export function JobCard({ job, company }: Omit<JobItemProps, "now">) {
  return (
    <li className="w-[82%] shrink-0 snap-start sm:w-84">
      <Link href={jobHref(job.id)} className="group pressable flex h-full flex-col overflow-hidden rounded-card bg-card shadow-raised">
        <Image src={sectorPhoto(company).image} alt="" sizes="340px" className="h-36 w-full object-cover" />
        <span className="flex flex-1 flex-col px-5 pb-5">
          <CompanyLogo name={companyName(company)} logoUrl={company?.logoUrl ?? null} className="-mt-7 ring-4 ring-card" />
          <span className="mt-3 line-clamp-2 text-lg leading-snug font-semibold underline-offset-4 group-hover:underline">{job.title}</span>
          <span className="mt-1 text-muted-foreground">
            {companyName(company)} · {job.canton}
          </span>
          <span className="mt-auto flex flex-wrap items-baseline justify-between gap-x-3 pt-4">
            <span className="font-semibold">{salaryLabel(job)}</span>
            <span className="text-sm text-muted-foreground">
              {KIND_LABEL[job.kind]} · {MODE_LABEL[job.mode]}
            </span>
          </span>
        </span>
      </Link>
    </li>
  );
}
