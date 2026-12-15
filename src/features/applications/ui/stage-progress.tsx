import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ApplicationStatus } from "@/shared/domain/types";
import { APPLICATION_STATUS } from "@/shared/ui/status";

// Etapas del embudo (A.7) en orden; descartada y retirada son salidas, no etapas.
export const STAGES = [
  "enviada",
  "en_revision",
  "preseleccionada",
  "entrevista",
  "evaluacion",
  "oferta",
  "contratada",
] as const satisfies readonly ApplicationStatus[];

function stageIndex(status: ApplicationStatus): number {
  return STAGES.findIndex((stage) => stage === status);
}

// Avance en una barra por tramos. Es un refuerzo visual: el estado siempre va escrito al lado.
export function StageBar({ status, className }: { readonly status: ApplicationStatus; readonly className?: string }) {
  const current = stageIndex(status);
  return (
    <span aria-hidden="true" className={cn("grid grid-cols-7 gap-1", className)}>
      {STAGES.map((stage, index) => (
        <span key={stage} className={cn("h-1.5 rounded-full", index <= current ? "bg-primary" : "bg-border")} />
      ))}
    </span>
  );
}

// Recorrido completo de una postulación con el nombre de cada etapa; en el celular solo se nombra la actual.
export function StageSteps({ status }: { readonly status: ApplicationStatus }) {
  const current = stageIndex(status);
  if (current === -1) return null;
  return (
    <div>
      <p className="mb-2 text-muted-foreground md:hidden">
        Etapa {current + 1} de {STAGES.length}
      </p>
      <StageBar status={status} className="md:hidden" />
      <ol aria-label="Etapas de la postulación" className="hidden grid-cols-7 gap-1 md:grid">
        {STAGES.map((stage, index) => (
          <li key={stage} aria-current={index === current ? "step" : undefined} className="space-y-2">
            <span className={cn("block h-1.5 rounded-full", index <= current ? "bg-primary" : "bg-border")} />
            <span className={cn("flex items-center gap-1 text-sm", index === current ? "font-semibold" : "text-muted-foreground")}>
              {index < current && <Check aria-hidden="true" className="size-4 shrink-0 text-primary" />}
              {APPLICATION_STATUS[stage].label}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
