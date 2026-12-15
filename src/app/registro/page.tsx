import type { Metadata } from "next";
import Link from "next/link";
import { AuthPage } from "@/features/auth/ui/auth-page";
import { RegisterForm } from "@/features/auth/ui/register-form";

export const metadata: Metadata = { title: "Crear cuenta" };

export default function RegisterPage() {
  return (
    <AuthPage
      title="Crear cuenta"
      subtitle="Gratis para estudiantes y graduados. Las empresas se verifican en máximo 48 horas laborables antes de publicar."
    >
      <RegisterForm />
      <p className="text-muted-foreground">
        ¿Ya tienes cuenta?{" "}
        <Link href="/ingresar" className="font-medium text-primary underline underline-offset-4">
          Ingresa
        </Link>
      </p>
    </AuthPage>
  );
}
