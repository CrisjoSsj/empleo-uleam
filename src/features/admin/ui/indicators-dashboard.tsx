"use client";

import { Clock, Hourglass, ShieldAlert, Timer } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useDatabase, useIsHydrated } from "@/shared/storage/store";
import { PageBody, PageHero, Section } from "@/shared/ui/page-shell";
import {
  APPLICATION_STATUS,
  COMPANY_STATUS,
  JOB_STATUS,
  StatusBadge,
} from "@/shared/ui/status";
import {
  computeIndicators,
  type Indicators,
  type Slice,
} from "../indicators";

type Tone = (typeof COMPANY_STATUS)["pendiente"]["tone"];
interface Meta {
  readonly label: string;
  readonly tone: Tone;
}

// El color refuerza, no informa solo: cada fila lleva etiqueta con ícono, cantidad y porcentaje en texto.
const BAR_TONE: Readonly<Record<Tone, string>> = {
  neutral: "bg-muted-foreground/60",
  progress: "bg-info",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-destructive",
};

function StatusBars<K extends string>({
  title,
  slices,
  meta,
  total,
  emptyText,
}: {
  readonly title: string;
  readonly slices: readonly Slice<K>[];
  readonly meta: Readonly<Record<K, Meta>>;
  readonly total: number;
  readonly emptyText: string;
}) {
  if (total === 0) {
    return <p className="rounded-card bg-muted p-6 text-muted-foreground">{emptyText}</p>;
  }
  return (
    <ul aria-label={`${title}: ${total} en total`} className="divide-y overflow-hidden rounded-card border bg-card">
      {slices.map((slice) => (
        <li key={slice.key} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-2 p-3 sm:grid-cols-[9.5rem_1fr_auto] md:px-5">
          <StatusBadge meta={meta[slice.key]} className="justify-self-start" />
          <span aria-hidden="true" className="order-3 col-span-2 h-2.5 overflow-hidden rounded-full bg-muted sm:order-none sm:col-span-1">
            <span
              className={cn("block h-full rounded-full", BAR_TONE[meta[slice.key].tone])}
              style={{ width: `${slice.percent}%` }}
            />
          </span>
          <span className="text-sm tabular-nums">
            <strong className="font-semibold">{slice.count}</strong>{" "}
            <span className="text-muted-foreground">
              {slice.count === 1 ? "registro" : "registros"} · {slice.percent} %
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}

function Kpi({ icon, label, value, detail }: { readonly icon: ReactNode; readonly label: string; readonly value: string; readonly detail: string }) {
  return (
    <div className="space-y-1 rounded-card border bg-card p-4">
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <span aria-hidden="true">{icon}</span>
        {label}
      </p>
      <p className="text-3xl font-bold tabular-nums">{value}</p>
      <p className="text-sm text-muted-foreground">{detail}</p>
    </div>
  );
}

function VerificationKpis({ indicators }: { readonly indicators: Indicators }) {
  const { verification } = indicators;
  const average =
    verification.averageHours === null
      ? "Sin datos"
      : `${verification.averageHours.toLocaleString("es-EC", { maximumFractionDigits: 1 })} h`;
  const within = verification.withinLimitPercent === null ? "Sin datos" : `${verification.withinLimitPercent} %`;
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <Kpi
        icon={<Timer className="size-4" />}
        label="Tiempo medio de verificación"
        value={average}
        detail={verification.resolved === 0 ? "Aún no hay decisiones" : `Sobre ${verification.resolved} ${verification.resolved === 1 ? "empresa resuelta" : "empresas resueltas"}`}
      />
      <Kpi
        icon={<Clock className="size-4" />}
        label={`Dentro de ${verification.limitHours} h`}
        value={within}
        detail="Decisiones tomadas en el plazo del SOP"
      />
      <Kpi
        icon={<Hourglass className="size-4" />}
        label="Esperando verificación"
        value={String(verification.pending)}
        detail={verification.pending === 1 ? "Empresa pendiente o en revisión" : "Empresas pendientes o en revisión"}
      />
      <Kpi
        icon={<ShieldAlert className="size-4" />}
        label="Plazo vencido"
        value={String(verification.overdue)}
        detail={verification.overdue === 0 ? "Ninguna fuera de plazo" : "Superan las horas permitidas"}
      />
    </div>
  );
}

export function IndicatorsDashboard() {
  const db = useDatabase();
  const isHydrated = useIsHydrated();

  if (!isHydrated) {
    return (
      <div aria-busy="true" aria-label="Cargando indicadores" className="flex flex-1 flex-col">
        <PageHero title="Indicadores de la plataforma" />
        <PageBody>
          <div className="h-40 animate-pulse rounded-card bg-muted" />
          <div className="h-64 animate-pulse rounded-card bg-muted" />
        </PageBody>
      </div>
    );
  }

  // La hora se lee solo en el navegador: durante el prerender no existe un "ahora" estable.
  const indicators = computeIndicators(db, new Date());
  return (
    <>
      <PageHero
        title="Indicadores de la plataforma"
        subtitle="Estado de empresas, vacantes y postulaciones, y qué tan rápido se verifica a las empresas."
      />
      <PageBody>
        <Section title="Verificación de empresas" index={0}>
          <VerificationKpis indicators={indicators} />
        </Section>
        <Section title="Empresas por estado" index={1}>
          <StatusBars
            title="Empresas por estado"
            slices={indicators.companies}
            meta={COMPANY_STATUS}
            total={indicators.totals.companies}
            emptyText="Aún no hay empresas registradas. Cuando una empresa envíe su registro aparecerá aquí."
          />
        </Section>
        <Section title="Vacantes por estado" index={2}>
          <StatusBars
            title="Vacantes por estado"
            slices={indicators.jobs}
            meta={JOB_STATUS}
            total={indicators.totals.jobs}
            emptyText="Aún no hay vacantes. Aparecerán cuando una empresa aprobada publique."
          />
        </Section>
        <Section title="Postulaciones por estado" index={3}>
          <StatusBars
            title="Postulaciones por estado"
            slices={indicators.applications}
            meta={APPLICATION_STATUS}
            total={indicators.totals.applications}
            emptyText="Aún no hay postulaciones. Aparecerán cuando los candidatos se postulen."
          />
        </Section>
      </PageBody>
    </>
  );
}
