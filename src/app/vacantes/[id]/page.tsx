import type { Metadata } from "next";
import { Suspense } from "react";
import { JobDetail, JobDetailSkeleton } from "@/features/jobs/ui/job-detail";

export const metadata: Metadata = { title: "Detalle de la vacante" };

// El id solo se conoce al abrir la página (las vacantes viven en el navegador), por eso va dentro de Suspense.
export default function JobPage({ params }: { readonly params: Promise<{ readonly id: string }> }) {
  return (
    <Suspense fallback={<JobDetailSkeleton />}>{params.then(({ id }) => <JobDetail jobId={id} />)}</Suspense>
  );
}
