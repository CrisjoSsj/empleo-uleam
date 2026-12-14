"use client";

import { useState } from "react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CompanyLogo } from "@/features/company/ui/company-logo";
import { isJobOpen } from "@/features/jobs/labels";
import { OpenJobsList } from "@/features/jobs/ui/open-jobs-list";
import { useDatabase, useIsHydrated } from "@/shared/storage/store";
import { PageBody, PageHero, Section } from "@/shared/ui/page-shell";
import { ResetDemoData } from "@/shared/ui/reset-demo-data";
import { SearchField } from "@/shared/ui/search-field";

function OpenCount() {
  const db = useDatabase();
  const isHydrated = useIsHydrated();
  if (!isHydrated) return null;
  const now = new Date();
  const count = db.jobs.filter((job) => isJobOpen(job, now)).length;
  return (
    <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
      <span aria-hidden="true" className="live-dot size-2 rounded-full bg-success" />
      {count === 1 ? "1 abierta ahora" : `${count} abiertas ahora`}
    </span>
  );
}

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
    <ul tabIndex={0} aria-label="Empresas verificadas, desliza para ver más" className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] md:mx-0 md:scroll-px-0 md:px-0">
      {companies.map((company) => {
        const openJobs = db.jobs.filter((job) => job.companyId === company.id && isJobOpen(job, now)).length;
        return (
          <li key={company.id} className="flex w-[78%] shrink-0 snap-start items-center gap-4 rounded-card border bg-card p-4 sm:w-72">
            <CompanyLogo name={company.tradeName || company.legalName} logoUrl={company.logoUrl} />
            <span className="min-w-0">
              <span className="block truncate font-semibold">{company.tradeName || company.legalName}</span>
              <span className="block truncate text-sm text-muted-foreground">{company.sectors[0]}</span>
              <span className="block text-sm font-medium text-primary">
                {openJobs === 1 ? "1 vacante" : `${openJobs} vacantes`}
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
      <PageHero
        title="Empleo y prácticas para estudiantes y graduados de la ULEAM"
        subtitle="Empresas verificadas de Manabí publican aquí. Completas tu perfil una vez y postulas con un clic. Gratis para estudiantes y graduados."
      >
        <div className="space-y-4">
          <SearchField
            value={query}
            onChange={setQuery}
            label="Buscar vacantes"
            placeholder="Cargo, empresa o cantón"
          />
          <div className="flex flex-wrap gap-3">
            <Link href="/registro" className={buttonVariants({ size: "lg" })}>
              Crear cuenta gratis
            </Link>
            <Link
              href="/ingresar"
              className={cn(buttonVariants({ size: "lg", variant: "ghost" }), "text-brand-foreground hover:bg-white/10 hover:text-brand-foreground")}
            >
              Ya tengo cuenta
            </Link>
          </div>
        </div>
      </PageHero>
      <PageBody>
        <Section title={query.trim() ? "Resultados" : "Vacantes abiertas"} action={<OpenCount />} index={0}>
          <OpenJobsList query={query} onClearQuery={() => setQuery("")} />
        </Section>
        <Section title="Empresas verificadas" index={1}>
          <VerifiedCompanies />
        </Section>
        <Section title="Para revisar el prototipo" index={2}>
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
