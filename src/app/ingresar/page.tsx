import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/features/auth/ui/login-form";
import { PageBody, PageHero } from "@/shared/ui/page-shell";

export const metadata: Metadata = { title: "Ingresar" };

export default function LoginPage() {
  return (
    <>
      <PageHero size="compact" title="Ingresar" subtitle="Con el correo y la contraseña de tu cuenta." />
      <PageBody width="narrow">
        <Suspense fallback={<div aria-busy="true" aria-label="Cargando" className="h-64 animate-pulse rounded-card bg-muted" />}>
          <LoginForm />
        </Suspense>
      </PageBody>
    </>
  );
}
