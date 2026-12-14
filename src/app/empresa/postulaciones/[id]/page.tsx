import type { Metadata } from "next";
import { Suspense } from "react";
import { ApplicationManagerScreen } from "@/features/applications/ui/application-manager";

export const metadata: Metadata = {
  title: { absolute: "Gestionar postulación · Empleo ULEAM" },
};

const LOADING = <div aria-busy="true" aria-label="Cargando postulación" className="h-64 animate-pulse rounded-card bg-muted" />;

export default function ApplicationPage({ params }: { readonly params: Promise<{ readonly id: string }> }) {
  return (
    <Suspense fallback={LOADING}>
      {params.then(({ id }) => (
        <ApplicationManagerScreen applicationId={id} />
      ))}
    </Suspense>
  );
}
