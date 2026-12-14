"use client";

import { useRef, useState, type SubmitEvent } from "react";
import Link from "next/link";
import { CalendarClock, CircleAlert } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import type { Application, Job, User } from "@/shared/domain/types";
import { isApplicationClosed } from "@/shared/domain/workflows";
import { formatDate } from "@/shared/format";
import { useDatabase } from "@/shared/storage/store";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { FormField, focusFirstInvalid } from "@/shared/ui/form-field";
import { APPLICATION_STATUS, StatusBadge } from "@/shared/ui/status";
import { ROLE_LABEL, useSession } from "@/features/auth/session";
import { missingApplicationSections } from "@/features/candidate/domain";
import { profilePathFromJob } from "@/features/candidate/return-path";
import { formatSectionList } from "@/features/candidate/ui/profile-progress";
import { isJobOpen } from "@/features/jobs/labels";
import { acceptHire, cancelApplication, submitApplication } from "../actions";
import {
  COVER_LETTER_MAX,
  findCurrentApplication,
  type ApplyError,
} from "../domain";
import { applicationMessage } from "../messages";

const PANEL = "space-y-4 rounded-card border bg-card p-5";

// A.8: la empresa registra la contratación y el candidato la confirma desde su postulación.
function HireConfirmation({ application, user }: { readonly application: Application; readonly user: User }) {
  const { hire } = application;
  if (!hire) return null;

  function handleConfirm() {
    const result = acceptHire(application.id, user.id);
    if (result.ok) toast.success("Confirmaste tu contratación. ¡Éxitos en tu nuevo trabajo!");
    else toast.error(applicationMessage(result.error));
  }

  return (
    <div className="space-y-3">
      <p>
        La empresa registró tu contratación como <span className="font-medium">{hire.position}</span> ({hire.contractType},{" "}
        {hire.salaryRange}) desde el {formatDate(`${hire.startDate}T12:00:00`)}.
      </p>
      {hire.confirmedAt ? (
        <p className="text-muted-foreground">Confirmaste la contratación el {formatDate(hire.confirmedAt)}.</p>
      ) : (
        <Button size="lg" onClick={handleConfirm}>
          Confirmar contratación
        </Button>
      )}
    </div>
  );
}

function ApplicationStatusCard({
  application,
  user,
}: {
  readonly application: Application;
  readonly user: User;
}) {
  const [isConfirming, setIsConfirming] = useState(false);
  const isClosed = isApplicationClosed(application.status);

  function handleWithdraw() {
    setIsConfirming(false);
    const result = cancelApplication(application.id, user.id);
    if (result.ok)
      toast.success(
        "Retiraste tu postulación. Puedes volver a postular mientras la vacante siga abierta.",
      );
    else toast.error(applicationMessage(result.error));
  }

  return (
    <div className={PANEL}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <StatusBadge meta={APPLICATION_STATUS[application.status]} />
        <span className="text-sm text-muted-foreground">
          Postulaste el {formatDate(application.createdAt)}
        </span>
      </div>
      {application.discardReason && (
        <p>
          <span className="font-medium">Motivo que indicó la empresa:</span>{" "}
          {application.discardReason}
        </p>
      )}
      {application.interview && application.status === "entrevista" && (
        <p className="flex items-start gap-2">
          <CalendarClock
            aria-hidden="true"
            className="mt-0.5 size-5 shrink-0 text-info"
          />
          <span>
            Entrevista el {formatDate(application.interview.at)} a las{" "}
            {new Date(application.interview.at).toLocaleTimeString("es-EC", {
              hour: "2-digit",
              minute: "2-digit",
            })}{" "}
            · {application.interview.mode} · {application.interview.place}
          </span>
        </p>
      )}
      {application.hire ? (
        <HireConfirmation application={application} user={user} />
      ) : (
        <p className="text-muted-foreground">
          {isClosed
            ? "Este proceso terminó."
            : "La empresa revisa tu perfil. Verás aquí cada cambio de estado."}
        </p>
      )}
      {!isClosed && (
        <>
          <Button variant="outline" onClick={() => setIsConfirming(true)}>
            Retirar postulación
          </Button>
          <ConfirmDialog
            isOpen={isConfirming}
            onOpenChange={setIsConfirming}
            title="¿Retirar tu postulación?"
            description="La empresa dejará de ver tu postulación en su proceso. Podrás volver a postular mientras la vacante siga abierta."
            confirmLabel="Sí, retirar"
            onConfirm={handleWithdraw}
            isDestructive
          />
        </>
      )}
    </div>
  );
}

function ApplyForm({ job, user }: { readonly job: Job; readonly user: User }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [coverLetter, setCoverLetter] = useState("");
  const [hasConsent, setHasConsent] = useState(false);
  const [error, setError] = useState<ApplyError | "almacenamiento" | null>(
    null,
  );

  const letterError =
    error === "carta_muy_larga" ? applicationMessage(error) : null;
  const consentError =
    error === "consentimiento_requerido" ? applicationMessage(error) : null;
  const generalError =
    error && !letterError && !consentError ? applicationMessage(error) : null;

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = submitApplication({
      jobId: job.id,
      candidateUserId: user.id,
      coverLetter,
      hasConsent,
    });
    if (!result.ok) {
      setError(result.error);
      // Espera al render del error para mover el foco al campo marcado.
      requestAnimationFrame(() => focusFirstInvalid(formRef.current));
      return;
    }
    toast.success("Postulación enviada. La empresa ya puede ver tu perfil.");
  }

  return (
    <form ref={formRef} noValidate onSubmit={handleSubmit} className={PANEL}>
      {generalError && (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-xl bg-destructive/10 p-4 text-destructive"
        >
          <CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
          <span>{generalError}</span>
        </p>
      )}
      <FormField
        id="postulacion-carta"
        label="Carta de presentación"
        hint={`Cuéntale a la empresa por qué encajas. ${coverLetter.length.toLocaleString("es-EC")} de ${COVER_LETTER_MAX.toLocaleString("es-EC")} caracteres.`}
        error={letterError}
      >
        {(control) => (
          <Textarea
            {...control}
            value={coverLetter}
            onChange={(event) => setCoverLetter(event.target.value)}
          />
        )}
      </FormField>
      <div className="space-y-2">
        <div className="flex items-start gap-3">
          <Checkbox
            id="postulacion-consentimiento"
            checked={hasConsent}
            onCheckedChange={(isChecked) => {
              setHasConsent(isChecked === true);
              if (error === "consentimiento_requerido") setError(null);
            }}
            aria-invalid={Boolean(consentError)}
            aria-describedby={
              consentError ? "postulacion-consentimiento-error" : undefined
            }
            className="mt-0.5"
          />
          <label
            htmlFor="postulacion-consentimiento"
            className="text-base leading-snug"
          >
            Confirmo que mis datos están actualizados y autorizo que esta
            empresa vea mi perfil y hoja de vida
          </label>
        </div>
        {consentError && (
          <p
            id="postulacion-consentimiento-error"
            className="flex items-start gap-1.5 text-sm text-destructive"
          >
            <CircleAlert
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0"
            />
            <span>{consentError}</span>
          </p>
        )}
      </div>
      <Button type="submit" size="lg" className="w-full">
        Postularme
      </Button>
    </form>
  );
}

// Panel de postulación del detalle: cambia según la sesión, el rol y el estado de la postulación.
export function ApplyPanel({
  job,
  now,
}: {
  readonly job: Job;
  readonly now: Date;
}) {
  const session = useSession();
  const db = useDatabase();

  if (session.status === "loading") {
    return (
      <div
        aria-busy="true"
        aria-label="Cargando postulación"
        className="h-48 animate-pulse rounded-card bg-muted"
      />
    );
  }
  if (session.status === "anonymous") {
    const next = encodeURIComponent(`/vacantes/${job.id}`);
    return (
      <div className={PANEL}>
        <p>
          Ingresa con tu cuenta de candidato para postularte. Es gratis para
          estudiantes y graduados ULEAM.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            href={`/ingresar?siguiente=${next}`}
            className={buttonVariants({ size: "lg" })}
          >
            Ingresar para postular
          </Link>
          <Link
            href="/registro"
            className={buttonVariants({ size: "lg", variant: "outline" })}
          >
            Crear cuenta
          </Link>
        </div>
      </div>
    );
  }

  const { user } = session;
  if (user.role !== "candidato") {
    return (
      <p className="rounded-card bg-muted p-5 text-muted-foreground">
        Las postulaciones son para candidatos. Ingresaste como{" "}
        {ROLE_LABEL[user.role].toLowerCase()}.
      </p>
    );
  }

  const current = findCurrentApplication(db, job.id, user.id);
  if (current && current.status !== "retirada")
    return <ApplicationStatusCard application={current} user={user} />;
  if (!isJobOpen(job, now)) {
    return (
      <p className="rounded-card bg-muted p-5 text-muted-foreground">
        Esta vacante ya no recibe postulaciones.
      </p>
    );
  }
  // Antes de escribir la carta: sin las cuatro secciones básicas del perfil no se puede postular.
  const missing = missingApplicationSections(db, user.id, now);
  if (missing.length > 0) {
    return (
      <div className={PANEL}>
        <p>
          Para postular completa tu perfil. Te falta: {formatSectionList(missing)}.
        </p>
        <Link href={profilePathFromJob(job.id)} className={buttonVariants({ size: "lg" })}>
          Completar mi perfil
        </Link>
      </div>
    );
  }
  return <ApplyForm job={job} user={user} />;
}
