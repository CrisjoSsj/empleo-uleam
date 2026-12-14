import type { Metadata } from "next";
import { Suspense } from "react";
import { JobPublicationScreen } from "@/features/jobs/ui/job-publication-form";

export const metadata: Metadata = { title: "Editar vacante" };

export default function EditJobPage({ params }: { readonly params: Promise<{ readonly id: string }> }) {
  return (
    <Suspense fallback={<div aria-busy="true" aria-label="Cargando vacante" className="h-64 animate-pulse rounded-card bg-muted" />}>
      {params.then(({ id }) => <JobPublicationScreen jobId={id} />)}
    </Suspense>
  );
}
