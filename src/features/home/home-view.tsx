"use client";

import { useState } from "react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { CompanyLogo } from "@/features/company/ui/company-logo";
import { isJobOpen } from "@/features/jobs/labels";
import { OpenJobsList } from "@/features/jobs/ui/open-jobs-list";
import { useDatabase, useIsHydrated } from "@/shared/storage/store";
import { PageBody, Section } from "@/shared/ui/page-shell";
import { ResetDemoData } from "@/shared/ui/reset-demo-data";
import { HomeHero } from "./home-hero";

function VerifiedCompanies() {
  const db = useDatabase();
  const isHydrated = useIsHydrated();
  if (!isHydrated) return <div aria-busy="true" aria-label="Cargando empresas" className="h-28 animate-pulse rounded-card bg-muted" />;
  const now = new Date();
  const companies = db.companies.filter((company) => company.status === "aprobada");
  if (companies.length === 0) {
    return (
      <p className="rounded-card bg-muted p-6 text-muted-foreground">
        Aún no hay empresas verificadas. Cuando la Unidad de Empleabilidad apruebe un registro, aparecerá aquí.
      </p>
    );
  }
  return (
    <ul className="grid gap-x-10 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
      {companies.map((company) => {
        const openJobs = db.jobs.filter((job) => job.companyId === company.id && isJobOpen(job, now)).length;
        return (
          <li key={company.id} className="flex items-center gap-4">
            <CompanyLogo name={company.tradeName || company.legalName} logoUrl={company.logoUrl} size="lg" />
            <span className="min-w-0">
              <span className="block text-lg font-semibold">{company.tradeName || company.legalName}</span>
              <span className="block text-muted-foreground">
                {company.sectors[0]} ·{" "}
                <span className="whitespace-nowrap">{openJobs === 1 ? "1 vacante" : `${openJobs} vacantes`}</span>
              </span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export function HomeView() {
  const [query, setQuery] = useState("");
  return (
    <>
      <HomeHero query={query} onQueryChange={setQuery} />
      <PageBody>
        <Section title={query.trim() ? "Resultados" : "Vacantes abiertas"}>
          <OpenJobsList query={query} onClearQuery={() => setQuery("")} />
        </Section>
        <Section title="Empresas verificadas">
          <VerifiedCompanies />
        </Section>
        <Section title="Para revisar el prototipo">
          <p className="max-w-2xl text-muted-foreground">
            Usa las cuentas de prueba de candidato, empresa y administración. Todos los datos son ficticios y se guardan
            solo en este navegador.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/ingresar#cuentas-prueba" className={buttonVariants({ variant: "outline" })}>
              Ver cuentas de prueba
            </Link>
            <ResetDemoData />
          </div>
        </Section>
      </PageBody>
    </>
  );
}
