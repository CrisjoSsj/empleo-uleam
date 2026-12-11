import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckInbox } from "@/features/auth/ui/verify-email";
import { PageBody, PageHero } from "@/shared/ui/page-shell";

export const metadata: Metadata = { title: "Verifica tu correo" };

export default function VerifyEmailPage() {
  return (
    <>
      <PageHero size="compact" title="Verifica tu correo" subtitle="Un paso más y tu cuenta queda activa." />
      <PageBody width="narrow">
        <Suspense fallback={<div aria-busy="true" aria-label="Cargando" className="h-40 animate-pulse rounded-card bg-muted" />}>
          <CheckInbox />
        </Suspense>
      </PageBody>
    </>
  );
}
