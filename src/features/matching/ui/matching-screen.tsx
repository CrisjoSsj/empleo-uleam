"use client";

import { useRef, useState, type SubmitEvent } from "react";
import Link from "next/link";
import { CircleAlert } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import type { User } from "@/shared/domain/types";
import { useDatabase } from "@/shared/storage/store";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { focusFirstInvalid } from "@/shared/ui/form-field";
import { PageBody, PageHero, Section } from "@/shared/ui/page-shell";
import { companyName, jobHref } from "@/features/jobs/ui/job-items";
import { disableMatching, enableMatching, matchingMessage, type MatchingError } from "../actions";
import { hasActiveMatchingConsent, listJobMatches, MATCHING_CONSENT_VERSION } from "../domain";
import { MatchResult } from "./match-result";

const CONSENT_ID = "emparejamiento-consentimiento";

function HowItWorks() {
  return (
    <ul className="max-w-prose list-disc space-y-2 pl-5">
      <li>Compara solo tus competencias técnicas y su nivel con las que pide cada vacante.</li>
      <li>No usa tu sexo, edad, etnia, discapacidad, nombre ni lugar de residencia.</li>
      <li>Aplica reglas fijas que puedes revisar. No usa un modelo de inteligencia artificial.</li>
      <li>Es una ayuda: no te descarta ni te postula. Tú decides a qué postular y la empresa revisa cada perfil.</li>
    </ul>
  );
}

function ConsentForm({ user }: { readonly user: User }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [hasConsent, setHasConsent] = useState(false);
  const [error, setError] = useState<MatchingError | null>(null);
  const isFieldError = error === "consentimiento_requerido";

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = enableMatching(user.id, hasConsent);
    if (!result.ok) {
      setError(result.error);
      requestAnimationFrame(() => focusFirstInvalid(formRef.current));
      return;
    }
    toast.success("Activaste la comparación de competencias.");
  }

  return (
    <form ref={formRef} noValidate onSubmit={handleSubmit} className="max-w-prose space-y-4 rounded-card border bg-card p-5">
      {error && !isFieldError && (
        <p role="alert" className="flex items-start gap-2 rounded-xl bg-destructive/10 p-4 text-destructive">
          <CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
          <span>{matchingMessage(error)}</span>
        </p>
      )}
      <div className="space-y-2">
        <div className="flex items-start gap-3">
          <Checkbox
            id={CONSENT_ID}
            checked={hasConsent}
            onCheckedChange={(isChecked) => {
              setHasConsent(isChecked === true);
              setError(null);
            }}
            aria-invalid={isFieldError}
            aria-describedby={isFieldError ? `${CONSENT_ID}-error` : undefined}
            className="mt-0.5"
          />
          <label htmlFor={CONSENT_ID} className="text-base leading-snug">
            Autorizo comparar de forma automática mis competencias técnicas con las vacantes, y que las empresas a las
            que me postule vean esa comparación
          </label>
        </div>
        {isFieldError && (
          <p id={`${CONSENT_ID}-error`} className="flex items-start gap-1.5 text-sm text-destructive">
            <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            <span>{matchingMessage(error)}</span>
          </p>
        )}
      </div>
      <p className="text-sm text-muted-foreground">
        Es opcional y puedes retirarla cuando quieras. Versión del texto: {MATCHING_CONSENT_VERSION}.
      </p>
      <Button type="submit" size="lg">
        Activar comparación
      </Button>
    </form>
  );
}

function RevokeConsent({ user }: { readonly user: User }) {
  const [isConfirming, setIsConfirming] = useState(false);

  function handleRevoke() {
    setIsConfirming(false);
    const result = disableMatching(user.id);
    if (result.ok) toast.success("Retiraste tu autorización. Ya no comparamos tus competencias.");
    else toast.error(matchingMessage(result.error));
  }

  return (
    <>
      <Button variant="outline" onClick={() => setIsConfirming(true)}>
        Retirar autorización
      </Button>
      <ConfirmDialog
        isOpen={isConfirming}
        onOpenChange={setIsConfirming}
        title="¿Retirar tu autorización?"
        description="Ni tú ni las empresas verán la comparación. Tus postulaciones siguen igual y puedes activarla de nuevo cuando quieras."
        confirmLabel="Sí, retirar"
        onConfirm={handleRevoke}
      />
    </>
  );
}

function EmptyMatches({
  children,
  action = { href: "/candidato", label: "Volver al inicio" },
}: {
  readonly children: string;
  readonly action?: { readonly href: string; readonly label: string };
}) {
  return (
    <div className="space-y-4 rounded-card bg-muted p-6">
      <p>{children}</p>
      <Link href={action.href} className={buttonVariants({ variant: "outline" })}>
        {action.label}
      </Link>
    </div>
  );
}

function Matches({ user }: { readonly user: User }) {
  const db = useDatabase();
  const items = listJobMatches(db, user.id, new Date());

  if (items.length === 0)
    return <EmptyMatches>No hay vacantes abiertas para comparar. Vuelve a revisar en unos días.</EmptyMatches>;
  if (items.some(({ match }) => match.status === "perfil_sin_competencias"))
    return (
      <EmptyMatches action={{ href: "/candidato/perfil", label: "Completar mi perfil" }}>
        Tu perfil aún no tiene competencias técnicas. Cuando las agregues, verás aquí la comparación con cada vacante.
      </EmptyMatches>
    );

  return (
    <div className="space-y-6">
      <p className="max-w-prose text-muted-foreground">
        Primero aparecen las vacantes con menos competencias obligatorias pendientes; si empatan, las que más
        competencias cumples. El orden no limita a cuáles puedes postularte.
      </p>
      <ul className="space-y-8">
        {items.map(({ job, match }) => (
          <li key={job.id} className="space-y-3">
            <div>
              <h3 className="text-lg leading-snug font-semibold">
                <Link href={jobHref(job.id)} className="text-primary underline-offset-4 hover:underline">
                  {job.title}
                </Link>
              </h3>
              <p className="text-muted-foreground">
                {companyName(db.companies.find((item) => item.id === job.companyId))} · {job.canton}
              </p>
            </div>
            <MatchResult match={match} />
          </li>
        ))}
      </ul>
    </div>
  );
}

export function MatchingScreen({ user }: { readonly user: User }) {
  const isActive = hasActiveMatchingConsent(useDatabase(), user.id);
  return (
    <>
      <PageHero
        size="compact"
        title="Tus competencias y las vacantes"
        subtitle="Mira qué competencias coinciden y cuáles te faltan en cada vacante abierta."
      />
      <PageBody>
        {isActive && (
          <Section title="Comparación por vacante" index={0}>
            <Matches user={user} />
          </Section>
        )}
        <Section title="Cómo funciona" index={1}>
          <HowItWorks />
        </Section>
        <Section title="Tu autorización" index={2}>
          {isActive ? <RevokeConsent user={user} /> : <ConsentForm user={user} />}
        </Section>
      </PageBody>
    </>
  );
}
