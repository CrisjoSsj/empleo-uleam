import type { Job } from "@/shared/domain/types";
import { formatMoney } from "@/shared/format";

export const MODE_LABEL: Readonly<Record<Job["mode"], string>> = {
  presencial: "Presencial",
  remoto: "Remoto",
  hibrido: "Híbrido",
};

export const KIND_LABEL: Readonly<Record<Job["kind"], string>> = {
  empleo: "Empleo",
  pasantia: "Pasantía",
  proyecto: "Proyecto",
};

export function salaryLabel(job: Job): string {
  if (job.isSalaryHidden) return "Salario a convenir";
  if (job.salaryMin === job.salaryMax) return formatMoney(job.salaryMin);
  return `${formatMoney(job.salaryMin)} – ${formatMoney(job.salaryMax)}`;
}

export function isJobOpen(job: Job, now: Date): boolean {
  return job.status === "publicada" && hasJobOpened(job, now) && new Date(job.closesAt) > now;
}

export function hasJobOpened(job: Job, now: Date): boolean {
  return !job.opensAt || new Date(job.opensAt) <= now;
}

export function matchesQuery(job: Job, companyName: string, query: string): boolean {
  const terms = query.trim().toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "").split(/\s+/).filter(Boolean);
  if (terms.length === 0) return true;
  const haystack = [job.title, companyName, job.area, job.canton, ...job.careers]
    .join(" ")
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
  return terms.every((term) => haystack.includes(term));
}
