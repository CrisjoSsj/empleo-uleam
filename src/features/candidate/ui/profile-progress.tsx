"use client";

import { Progress, ProgressLabel, ProgressValue } from "@/components/ui/progress";
import { formatDate } from "@/shared/format";
import { PROFILE_VISIBILITY, StatusBadge } from "@/shared/ui/status";
import { SECTION_TITLE, type ProfileCompletion, type ProfileSection } from "../domain";

const LIST_FORMAT = new Intl.ListFormat("es-EC", { style: "long", type: "conjunction" });

// «Formación, Competencias y Experiencia»: secciones del perfil en una frase.
export function formatSectionList(sections: readonly ProfileSection[]): string {
  return LIST_FORMAT.format(sections.map((section) => SECTION_TITLE[section]));
}

function visibilityHint(completion: ProfileCompletion): string {
  const consent = completion.visibilityConsent;
  if (consent && completion.isComplete) {
    return `Lo autorizaste el ${formatDate(consent.grantedAt)}, versión ${consent.version}.`;
  }
  if (consent) return "Lo autorizaste; será visible cuando completes todas las secciones.";
  return completion.isComplete
    ? "No autorizaste que las empresas vean tu perfil en sus búsquedas."
    : "Completa tu perfil y decide en el último paso si las empresas pueden verlo.";
}

// Avance del perfil (A.4): porcentaje, secciones pendientes y estado de visibilidad para las empresas.
export function ProfileProgress({ completion }: { readonly completion: ProfileCompletion }) {
  const text = `${completion.percent} % completo`;
  return (
    <div className="space-y-3">
      <Progress value={completion.percent} getAriaValueText={() => text}>
        <ProgressLabel className="text-base">Avance de tu perfil</ProgressLabel>
        <ProgressValue className="text-base font-semibold text-foreground">{() => text}</ProgressValue>
      </Progress>
      <p className="text-muted-foreground">
        {completion.isComplete
          ? "Completaste las cinco secciones."
          : `Te falta: ${formatSectionList(completion.missing)}.`}
      </p>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <StatusBadge meta={PROFILE_VISIBILITY[completion.isVisible ? "visible" : "oculto"]} />
        <span className="text-sm text-muted-foreground">{visibilityHint(completion)}</span>
      </div>
    </div>
  );
}
