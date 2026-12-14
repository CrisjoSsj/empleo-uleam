"use client";

import Link from "next/link";
import type { Job, User } from "@/shared/domain/types";
import { profilePathFromJob } from "@/features/candidate/return-path";
import { useDatabase } from "@/shared/storage/store";
import { StatusBadge } from "@/shared/ui/status";
import { matchJob, type JobMatch, type SkillCount, type SkillMatch } from "../domain";

const SKILL_LEVEL = { basico: "básico", intermedio: "intermedio", avanzado: "avanzado" } as const;

const MATCH_STATUS = {
  cumple: { label: "Cumple", tone: "success" },
  nivel_menor: { label: "Nivel menor", tone: "warning" },
  falta: { label: "No está en el perfil", tone: "neutral" },
} as const;

function countLabel({ met, total }: SkillCount, kind: string): string | null {
  return total > 0 ? `${met} de ${total} ${kind}` : null;
}

function levelDetail(item: SkillMatch): string {
  const required = `Pide nivel ${SKILL_LEVEL[item.requiredLevel]}`;
  return item.candidateLevel ? `${required} · en el perfil: ${SKILL_LEVEL[item.candidateLevel]}` : required;
}

// Explica el resultado competencia por competencia; no hay puntaje ni porcentaje.
export function MatchResult({ match }: { readonly match: JobMatch }) {
  if (match.status === "sin_consentimiento") return null;
  if (match.status !== "comparada") {
    return (
      <p className="text-muted-foreground">
        {match.status === "perfil_sin_competencias"
          ? "El perfil aún no tiene competencias técnicas, así que no hay nada que comparar."
          : "Esta vacante no indica competencias, así que no hay nada que comparar."}
      </p>
    );
  }

  const { items, mandatory, desirable } = match.comparison;
  const summary = [countLabel(mandatory, "obligatorias"), countLabel(desirable, "deseables")].filter(Boolean).join(" y ");
  return (
    <div className="space-y-3">
      <p className="font-medium">Competencias que cumple el perfil: {summary}.</p>
      <ul className="divide-y rounded-card border bg-card">
        {items.map((item) => (
          <li key={item.skill} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 p-4">
            <span className="min-w-0">
              <span className="block font-medium">{item.skill}</span>
              <span className="block text-sm text-muted-foreground">
                {item.isMandatory ? "Obligatoria" : "Deseable"} · {levelDetail(item)}
              </span>
            </span>
            <StatusBadge meta={MATCH_STATUS[item.status]} />
          </li>
        ))}
      </ul>
    </div>
  );
}

// Comparación en el detalle de la vacante. Nunca condiciona el formulario de postulación.
export function CandidateJobMatch({ job, user }: { readonly job: Job; readonly user: User }) {
  const match = matchJob(useDatabase(), user.id, job);
  if (match.status === "sin_consentimiento") {
    return (
      <p>
        Puedes comparar tus competencias con las que pide esta vacante.{" "}
        <Link href="/candidato/emparejamiento" className="font-medium text-primary underline underline-offset-4">
          Activar la comparación
        </Link>
      </p>
    );
  }
  return (
    <div className="space-y-3">
      <MatchResult match={match} />
      {match.status === "perfil_sin_competencias" ? (
        // Postular exige la sección de competencias del perfil: aquí no se promete lo contrario.
        <p className="text-sm text-muted-foreground">
          Agrega tus competencias técnicas para ver la comparación; también hacen falta para postular.{" "}
          <Link href={profilePathFromJob(job.id)} className="font-medium text-primary underline underline-offset-4">
            Completar mi perfil
          </Link>
        </p>
      ) : (
        <p className="text-sm text-muted-foreground">
          Es solo una ayuda: puedes postularte aunque te falten competencias, y la decisión final es de una persona.
        </p>
      )}
    </div>
  );
}
