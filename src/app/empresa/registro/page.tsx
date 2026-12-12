"use client";

import Link from "next/link";
import { RequireRole } from "@/features/auth/session";
import { canEditCompany } from "@/features/company/domain";
import { CompanyForm } from "@/features/company/ui/company-form";
import { buttonVariants } from "@/components/ui/button";
import { useDatabase } from "@/shared/storage/store";
import { PageBody, PageHero } from "@/shared/ui/page-shell";

function Registration({ userId, children }: { readonly userId: string; readonly children: React.ReactNode }) {
  const db = useDatabase();
  const company = db.companies.find((item) => item.ownerUserId === userId);
  if (!canEditCompany(company)) {
    return (
      <PageBody width="narrow">
        <p className="rounded-card bg-muted p-6">Tu registro ya fue enviado y está en revisión. No se puede editar mientras la Unidad de Empleabilidad lo verifica.</p>
        <Link href="/empresa" className={buttonVariants({ size: "lg" })}>Volver a mi empresa</Link>
      </PageBody>
    );
  }
  return <PageBody width="narrow">{children}</PageBody>;
}

export default function CompanyRegistrationPage() {
  return (
    <RequireRole role="empresa">
      {(user) => (
        <>
          <PageHero size="compact" title="Registra tu empresa" subtitle="Verificamos tus datos en máximo 48 horas laborables. Puedes guardar y seguir después." />
          <Registration userId={user.id}>
            <CompanyForm user={user} />
          </Registration>
        </>
      )}
    </RequireRole>
  );
}
