import type { Metadata } from "next";
import { Suspense } from "react";
import { JobPipelineScreen } from "@/features/applications/ui/job-pipeline";

export const metadata: Metadata = { title: "Postulaciones de la vacante" };

const LOADING = <div aria-busy="true" aria-label="Cargando postulaciones" className="h-64 animate-pulse rounded-card bg-muted" />;

export default function JobPipelinePage({ params }: { readonly params: Promise<{ readonly id: string }> }) {
  return (
    <Suspense fallback={LOADING}>
      {params.then(({ id }) => (
        <JobPipelineScreen jobId={id} />
      ))}
    </Suspense>
  );
}
