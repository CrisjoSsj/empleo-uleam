"use client";

import { useLayoutEffect } from "react";
import Link from "next/link";
import { RequireRole } from "@/features/auth/session";
import { ArrowLeft, CalendarClock } from "lucide-react";
import type { Application, User } from "@/shared/domain/types";
import type { Database } from "@/shared/storage/database";
import { isApplicationClosed } from "@/shared/domain/workflows";
import { formatDate } from "@/shared/format";
import { useDatabase, useIsHydrated } from "@/shared/storage/store";
import { PageBody, PageHero, Section } from "@/shared/ui/page-shell";
import { APPLICATION_STATUS, StatusBadge } from "@/shared/ui/status";
import { matchJob } from "@/features/matching/domain";
import { MatchResult } from "@/features/matching/ui/match-result";
import { DiscardForm, HireForm, InterviewForm, StepButtons } from "./ats-forms";
import { NotYourJob } from "./job-pipeline";

const SKILL_LEVEL = {
  basico: "básico",
  intermedio: "intermedio",
  avanzado: "avanzado",
} as const;
const ACADEMIC_STATUS = {
  estudiante_ultimo_nivel: "Estudiante de último nivel",
  egresado: "Egresado",
  graduado: "Graduado",
} as const;

function formatDateTime(iso: string): string {
  return `${formatDate(iso)} a las ${new Date(iso).toLocaleTimeString("es-EC", { hour: "2-digit", minute: "2-digit" })}`;
}

function InterviewSummary({
  application,
}: {
  readonly application: Application;
}) {
  if (!application.interview) return null;
  return (
    <p className="flex items-start gap-2">
      <CalendarClock
        aria-hidden="true"
        className="mt-0.5 size-5 shrink-0 text-info"
      />
      <span>
        Entrevista el {formatDateTime(application.interview.at)} ·{" "}
        {application.interview.mode} · {application.interview.place}
      </span>
    </p>
  );
}

function Outcome({ application }: { readonly application: Application }) {
  if (application.status === "contratada" && application.hire) {
    const { hire } = application;
    return (
      <div className="space-y-2 rounded-card border bg-card p-5">
        <p className="font-semibold">
          {hire.position} · {hire.contractType} · {hire.salaryRange}
        </p>
        <p>Inicio: {formatDate(`${hire.startDate}T12:00:00`)}</p>
        <p className="text-muted-foreground">
          {hire.confirmedAt
            ? `El candidato confirmó el ${formatDate(hire.confirmedAt)}.`
            : "Pendiente de confirmar por el candidato."}
        </p>
      </div>
    );
  }
  if (application.status === "descartada")
    return <p>Motivo del descarte: {application.discardReason}</p>;
  return <p>El candidato retiró su postulación.</p>;
}

function NextStep({
  application,
  user,
  db,
}: {
  readonly application: Application;
  readonly user: User;
  readonly db: Database;
}) {
  const job = db.jobs.find((item) => item.id === application.jobId);
  if (!job) return null;
  if (application.status === "preseleccionada")
    return <InterviewForm application={application} user={user} />;
  if (application.status === "oferta")
    return <HireForm application={application} job={job} user={user} />;
  return (
    <div className="space-y-4">
      {application.status === "entrevista" && (
        <InterviewSummary application={application} />
      )}
      <StepButtons application={application} user={user} />
    </div>
  );
}

// Ficha de una postulación para la empresa: perfil, siguiente paso del embudo, descarte e historial (A.7, A.8).
export function ApplicationManager({
  applicationId,
  user,
}: {
  readonly applicationId: string;
  readonly user: User;
}) {
  const db = useDatabase();
  const isHydrated = useIsHydrated();
  if (!isHydrated)
    return (
      <div
        aria-busy="true"
        aria-label="Cargando postulación"
        className="h-64 animate-pulse rounded-card bg-muted"
      />
    );

  const application = db.applications.find((item) => item.id === applicationId);
  const job = db.jobs.find((item) => item.id === application?.jobId);
  const company = db.companies.find((item) => item.id === job?.companyId);
  if (!application || !job || company?.ownerUserId !== user.id)
    return <NotYourJob />;

  const candidate = db.users.find(
    (item) => item.id === application.candidateUserId,
  );
  const profile = db.candidates.find(
    (item) => item.userId === application.candidateUserId,
  );
  const isClosed = isApplicationClosed(application.status);
  const match = matchJob(db, application.candidateUserId, job);
  const actorName = (userId: string) =>
    userId === application.candidateUserId ? "Candidato" : "Empresa";

  return (
    <>
      <PageHero
        size="compact"
        title={
          candidate
            ? `${candidate.firstNames} ${candidate.lastNames}`
            : "Candidato"
        }
        subtitle={job.title}
      >
        <StatusBadge
          meta={APPLICATION_STATUS[application.status]}
          className="bg-white/90"
        />
      </PageHero>
      <PageBody>
        <Link
          href={`/empresa/vacantes/${job.id}`}
          className="inline-flex items-center gap-2 font-medium text-primary underline-offset-4 hover:underline"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Volver a las postulaciones
        </Link>

        <Section title={isClosed ? "Resultado" : "Siguiente paso"} index={0}>
          {isClosed ? (
            <Outcome application={application} />
          ) : (
            <NextStep application={application} user={user} db={db} />
          )}
        </Section>

        <Section title="Perfil" index={1}>
          {profile ? (
            <div className="space-y-4">
              <p className="text-lg">
                {profile.career} · {ACADEMIC_STATUS[profile.academicStatus]} ·{" "}
                {profile.canton}
              </p>
              {profile.summary && (
                <p className="max-w-prose text-muted-foreground">
                  {profile.summary}
                </p>
              )}
              <ul className="flex flex-wrap gap-2">
                {profile.technicalSkills.map((skill) => (
                  <li
                    key={skill.skill}
                    className="rounded-full bg-muted px-3 py-1.5 text-sm"
                  >
                    {skill.skill} · {SKILL_LEVEL[skill.level]}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="text-muted-foreground">
              El candidato aún no completa su perfil.
            </p>
          )}
          {application.coverLetter && (
            <blockquote className="max-w-prose border-l-4 border-primary/40 pl-4">
              {application.coverLetter}
            </blockquote>
          )}
        </Section>

        {/* Sin consentimiento vigente no se muestra ni se menciona la comparación. */}
        {match.status !== "sin_consentimiento" && (
          <Section title="Comparación de competencias" index={2}>
            <MatchResult match={match} />
            <p className="max-w-prose text-sm text-muted-foreground">
              Es una ayuda calculada con reglas fijas a partir de las competencias técnicas. No ordena ni descarta
              postulaciones: una persona debe revisar el perfil completo y tomar la decisión.
            </p>
          </Section>
        )}

        {!isClosed && (
          <Section title="Descartar" index={2}>
            <DiscardForm application={application} user={user} />
          </Section>
        )}

        <Section title="Historial" index={3}>
          <ol className="space-y-3">
            {application.history.toReversed().map((entry) => (
              <li
                key={`${entry.at}-${entry.to}`}
                className="flex flex-wrap items-center gap-x-3 gap-y-1"
              >
                <StatusBadge meta={APPLICATION_STATUS[entry.to]} />
                <span className="text-sm text-muted-foreground">
                  {formatDateTime(entry.at)} · {actorName(entry.byUserId)}
                  {entry.note && ` · ${entry.note}`}
                </span>
              </li>
            ))}
          </ol>
        </Section>
      </PageBody>
    </>
  );
}

// Punto de entrada de la ruta: protege por rol en el cliente (la página de servidor no puede pasar funciones).
export function ApplicationManagerScreen({ applicationId }: { readonly applicationId: string }) {
  useLayoutEffect(() => {
    document.title = "Gestionar postulación · Empleo ULEAM";
  }, []);

  return <RequireRole role="empresa">{(user) => <ApplicationManager applicationId={applicationId} user={user} />}</RequireRole>;
}
