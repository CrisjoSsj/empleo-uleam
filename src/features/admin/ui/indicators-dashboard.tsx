"use client";

import { CircleAlert } from "lucide-react";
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
    return <p className="rounded-card bg-muted p-6">{emptyText}</p>;
  }
  return (
    <ul aria-label={`${title}: ${total} en total`} className="divide-y border-y">
      {slices.map((slice) => (
        <li key={slice.key} className="space-y-2.5 py-3">
          <span className="flex items-center justify-between gap-3">
            <StatusBadge meta={meta[slice.key]} className="bg-transparent px-0 py-0 text-base" />
            <span className={cn("whitespace-nowrap", slice.count === 0 && "text-muted-foreground")}>
              <strong className="font-bold">{slice.count}</strong>{" "}
              <span className="text-muted-foreground">
                {slice.count === 1 ? "registro" : "registros"} · {slice.percent} %
              </span>
            </span>
          </span>
          <span aria-hidden="true" className="block h-2 rounded-r-sm bg-muted">
            <span
              className={cn("block h-full rounded-r-sm", BAR_TONE[meta[slice.key].tone])}
              style={{ width: `${slice.percent}%` }}
            />
          </span>
        </li>
      ))}
    </ul>
  );
}

function Kpi({
  label,
  value,
  detail,
  isAlert = false,
}: {
  readonly label: string;
  readonly value: string;
  readonly detail: string;
  readonly isAlert?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1 py-5 sm:px-6 sm:py-1 sm:first:pl-0">
      <dt className="flex items-center gap-1.5 font-semibold">
        {isAlert && <CircleAlert aria-hidden="true" className="size-5 shrink-0 text-destructive" />}
        {label}
      </dt>
      <dd className={cn("text-4xl font-bold tracking-tight", isAlert && "text-destructive")}>{value}</dd>
      <dd className="text-muted-foreground">{detail}</dd>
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
  const resolved = `${verification.resolved} ${verification.resolved === 1 ? "empresa resuelta" : "empresas resueltas"}`;
  const hasDecisions = verification.resolved > 0;
  return (
    <dl className="grid divide-y border-y sm:grid-cols-2 sm:gap-y-8 sm:divide-y-0 sm:py-6 lg:grid-cols-4 lg:divide-x">
      <Kpi
        label="Tiempo medio de verificación"
        value={average}
        detail={hasDecisions ? `Sobre ${resolved}` : "Aún no hay decisiones"}
      />
      {/* Solo cuenta lo ya decidido: las que siguen esperando fuera de plazo van en su propia cifra. */}
      <Kpi
        label={`Resueltas en ${verification.limitHours} h`}
        value={within}
        detail={hasDecisions ? `De ${resolved}; no cuenta las pendientes` : "Aún no hay decisiones"}
      />
      <Kpi
        label="Esperando verificación"
        value={String(verification.pending)}
        detail={verification.pending === 1 ? "Empresa pendiente o en revisión" : "Empresas pendientes o en revisión"}
      />
      <Kpi
        label="Plazo vencido"
        value={String(verification.overdue)}
        detail={verification.overdue === 0 ? "Ninguna fuera de plazo" : `${verification.overdue === 1 ? "Sigue" : "Siguen"} sin respuesta después de ${verification.limitHours} h`}
        isAlert={verification.overdue > 0}
      />
    </dl>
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
        <Section title="Verificación de empresas">
          <VerificationKpis indicators={indicators} />
        </Section>
        <div className="grid gap-x-12 gap-y-12 lg:grid-cols-3">
          <Section title="Empresas por estado">
            <StatusBars
              title="Empresas por estado"
              slices={indicators.companies}
              meta={COMPANY_STATUS}
              total={indicators.totals.companies}
              emptyText="Aún no hay empresas registradas. Cuando una empresa envíe su registro aparecerá aquí."
            />
          </Section>
          <Section title="Vacantes por estado">
            <StatusBars
              title="Vacantes por estado"
              slices={indicators.jobs}
              meta={JOB_STATUS}
              total={indicators.totals.jobs}
              emptyText="Aún no hay vacantes. Aparecerán cuando una empresa aprobada publique."
            />
          </Section>
          <Section title="Postulaciones por estado">
            <StatusBars
              title="Postulaciones por estado"
              slices={indicators.applications}
              meta={APPLICATION_STATUS}
              total={indicators.totals.applications}
              emptyText="Aún no hay postulaciones. Aparecerán cuando los candidatos se postulen."
            />
          </Section>
        </div>
      </PageBody>
    </>
  );
}
