import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthPage } from "@/features/auth/ui/auth-page";
import { LoginForm } from "@/features/auth/ui/login-form";

export const metadata: Metadata = { title: "Ingresar" };

export default function LoginPage() {
  return (
    <AuthPage
      title="Ingresar"
      subtitle="Con el correo y la contraseña de tu cuenta."
    >
      <Suspense fallback={<div aria-busy="true" aria-label="Cargando" className="h-64 animate-pulse rounded-card bg-muted" />}>
        <LoginForm />
      </Suspense>
    </AuthPage>
  );
}
