"use client";

import Link from "next/link";
import { RequireRole } from "@/features/auth/session";
import type { User } from "@/shared/domain/types";
import { canEditCompany } from "@/features/company/domain";
import { CompanyForm } from "@/features/company/ui/company-form";
import { buttonVariants } from "@/components/ui/button";
import { useDatabase } from "@/shared/storage/store";
import { PageBody, PageHero } from "@/shared/ui/page-shell";

function Registration({ user }: { readonly user: User }) {
  const db = useDatabase();
  const company = db.companies.find((item) => item.ownerUserId === user.id);
  if (!canEditCompany(company)) {
    return (
      <PageBody width="narrow">
        <p className="rounded-card bg-muted p-6">Tu registro ya fue enviado y está en revisión. No se puede editar mientras la Unidad de Empleabilidad lo verifica.</p>
        <Link href="/empresa" className={buttonVariants({ size: "lg" })}>Volver a mi empresa</Link>
      </PageBody>
    );
  }
  return (
    <>
      <PageHero
        width="narrow"
        title={company ? "Corrige tu registro de empresa" : "Registra tu empresa"}
        subtitle={company ? "Recuperamos los datos enviados para que actualices solo lo necesario. Vuelve a adjuntar los PDF que debas reenviar." : "Verificamos tus datos en máximo 48 horas laborables. Puedes guardar y seguir después."}
      />
      <PageBody width="narrow"><CompanyForm user={user} {...(company ? { existingCompany: company } : {})} /></PageBody>
    </>
  );
}

export default function CompanyRegistrationPage() {
  return (
    <RequireRole role="empresa">
      {(user) => (
        <Registration user={user} />
      )}
    </RequireRole>
  );
}
