import type { Metadata } from "next";
import Link from "next/link";
import { RegisterForm } from "@/features/auth/ui/register-form";
import { PageBody, PageHero } from "@/shared/ui/page-shell";

export const metadata: Metadata = { title: "Crear cuenta" };

export default function RegisterPage() {
  return (
    <>
      <PageHero
        size="compact"
        title="Crear cuenta"
        subtitle="Gratis para estudiantes y graduados. Las empresas se verifican en máximo 48 horas laborables antes de publicar."
      />
      <PageBody width="narrow">
        <RegisterForm />
        <p className="text-muted-foreground">
          ¿Ya tienes cuenta?{" "}
          <Link href="/ingresar" className="font-medium text-primary underline underline-offset-4">
            Ingresa
          </Link>
        </p>
      </PageBody>
    </>
  );
}
