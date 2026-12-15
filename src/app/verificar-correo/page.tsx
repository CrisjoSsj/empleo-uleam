import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthPage } from "@/features/auth/ui/auth-page";
import { CheckInbox } from "@/features/auth/ui/verify-email";

export const metadata: Metadata = { title: "Verifica tu correo" };

export default function VerifyEmailPage() {
  return (
    <AuthPage
      title="Verifica tu correo"
      subtitle="Un paso más y tu cuenta queda activa."
    >
      <Suspense fallback={<div aria-busy="true" aria-label="Cargando" className="h-40 animate-pulse rounded-card bg-muted" />}>
        <CheckInbox />
      </Suspense>
    </AuthPage>
  );
}
