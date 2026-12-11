"use client";

import { useState, type SubmitEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  CONTRACT_TYPES,
  DISCARD_REASONS,
  INTERVIEW_MODES,
  SALARY_RANGES,
} from "@/shared/domain/catalogs";
import type { Result } from "@/shared/domain/result";
import type {
  Application,
  ApplicationStatus,
  Job,
  User,
} from "@/shared/domain/types";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { FormField, focusFirstInvalid } from "@/shared/ui/form-field";
import { NativeSelect } from "@/shared/ui/native-select";
import { APPLICATION_STATUS } from "@/shared/ui/status";
import {
  bookInterview,
  moveToStep,
  registerHire,
  rejectApplication,
  type StorageError,
} from "../actions";
import type { AtsError, SimpleStep } from "../ats";
import { applicationMessage } from "../messages";

type Outcome = Result<null, AtsError | StorageError>;

// Aviso de éxito o de error general; los errores de un campo se muestran junto al campo.
function report(
  result: Outcome,
  success: string,
  fieldErrors: readonly AtsError[] = [],
): AtsError | null {
  if (result.ok) {
    toast.success(success);
    return null;
  }
  if (result.error !== "almacenamiento" && fieldErrors.includes(result.error))
    return result.error;
  toast.error(applicationMessage(result.error));
  return null;
}

const STEP_LABEL: Readonly<Record<SimpleStep, string>> = {
  en_revision: "Pasar a revisión",
  preseleccionada: "Preseleccionar",
  evaluacion: "Pasar a evaluación",
  oferta: "Hacer oferta",
};

// Pasos simples disponibles desde cada estado (el resto pide datos en su propio formulario).
const NEXT_STEPS: Partial<Record<ApplicationStatus, readonly SimpleStep[]>> = {
  enviada: ["en_revision"],
  en_revision: ["preseleccionada"],
  entrevista: ["evaluacion", "oferta"],
  evaluacion: ["oferta"],
};

export function StepButtons({
  application,
  user,
}: {
  readonly application: Application;
  readonly user: User;
}) {
  const steps = NEXT_STEPS[application.status] ?? [];
  if (steps.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-3">
      {steps.map((step, index) => (
        <Button
          key={step}
          size="lg"
          variant={index === steps.length - 1 ? "default" : "outline"}
          onClick={() =>
            report(
              moveToStep(application.id, user.id, step),
              `Postulación movida a «${APPLICATION_STATUS[step].label}».`,
            )
          }
        >
          {STEP_LABEL[step]}
        </Button>
      ))}
    </div>
  );
}

function toLocalInput(date: Date): string {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

export function InterviewForm({
  application,
  user,
}: {
  readonly application: Application;
  readonly user: User;
}) {
  const [at, setAt] = useState("");
  const [mode, setMode] = useState<string>(INTERVIEW_MODES[0]);
  const [place, setPlace] = useState("");
  const [error, setError] = useState<AtsError | null>(null);

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const iso = at ? new Date(at).toISOString() : "";
    const fieldError = report(
      bookInterview({
        applicationId: application.id,
        actorUserId: user.id,
        at: iso,
        mode,
        place,
      }),
      "Entrevista agendada. El candidato la ve en su postulación.",
      ["fecha_pasada", "datos_entrevista"],
    );
    setError(fieldError);
    if (fieldError) requestAnimationFrame(() => focusFirstInvalid(form));
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="space-y-4">
      <FormField
        id="entrevista-fecha"
        label="Fecha y hora"
        isRequired
        error={error === "fecha_pasada" ? applicationMessage(error) : null}
      >
        {(control) => (
          <Input
            {...control}
            type="datetime-local"
            min={toLocalInput(new Date())}
            value={at}
            onChange={(event) => setAt(event.target.value)}
          />
        )}
      </FormField>
      <FormField id="entrevista-modalidad" label="Modalidad" isRequired>
        {(control) => (
          <NativeSelect
            {...control}
            value={mode}
            onChange={(event) => setMode(event.target.value)}
          >
            {INTERVIEW_MODES.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </NativeSelect>
        )}
      </FormField>
      <FormField
        id="entrevista-lugar"
        label="Lugar o enlace"
        hint="Dirección de la oficina o enlace de la videollamada."
        isRequired
        error={error === "datos_entrevista" ? applicationMessage(error) : null}
      >
        {(control) => (
          <Input
            {...control}
            value={place}
            onChange={(event) => setPlace(event.target.value)}
          />
        )}
      </FormField>
      <Button type="submit" size="lg">
        Agendar entrevista
      </Button>
    </form>
  );
}

const HIRE_FIELDS: readonly AtsError[] = [
  "fecha_inicio_invalida",
  "cargo_invalido",
  "contrato_invalido",
  "rango_invalido",
];

export function HireForm({
  application,
  job,
  user,
}: {
  readonly application: Application;
  readonly job: Job;
  readonly user: User;
}) {
  const [startDate, setStartDate] = useState("");
  const [contractType, setContractType] = useState<string>(
    (CONTRACT_TYPES as readonly string[]).includes(job.contractType)
      ? job.contractType
      : "",
  );
  const [salaryRange, setSalaryRange] = useState("");
  const [position, setPosition] = useState(job.title.slice(0, 100));
  const [error, setError] = useState<AtsError | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const [form, setForm] = useState<HTMLFormElement | null>(null);

  function messageFor(code: AtsError): string | null {
    return error === code ? applicationMessage(code) : null;
  }

  function handleConfirm() {
    setIsConfirming(false);
    const fieldError = report(
      registerHire({
        applicationId: application.id,
        actorUserId: user.id,
        startDate,
        contractType,
        salaryRange,
        position,
      }),
      "Contratación registrada. Pedimos al candidato que la confirme.",
      HIRE_FIELDS,
    );
    setError(fieldError);
    if (fieldError) requestAnimationFrame(() => focusFirstInvalid(form));
  }

  return (
    <form
      ref={setForm}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        setIsConfirming(true);
      }}
      className="space-y-4"
    >
      <FormField
        id="contratacion-cargo"
        label="Cargo contratado"
        isRequired
        error={messageFor("cargo_invalido")}
      >
        {(control) => (
          <Input
            {...control}
            value={position}
            maxLength={100}
            onChange={(event) => setPosition(event.target.value)}
          />
        )}
      </FormField>
      <FormField
        id="contratacion-inicio"
        label="Fecha de inicio"
        isRequired
        error={messageFor("fecha_inicio_invalida")}
      >
        {(control) => (
          <Input
            {...control}
            type="date"
            value={startDate}
            onChange={(event) => setStartDate(event.target.value)}
          />
        )}
      </FormField>
      <FormField
        id="contratacion-contrato"
        label="Tipo de contrato"
        isRequired
        error={messageFor("contrato_invalido")}
      >
        {(control) => (
          <NativeSelect
            {...control}
            value={contractType}
            onChange={(event) => setContractType(event.target.value)}
          >
            <option value="">Elige una opción</option>
            {CONTRACT_TYPES.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </NativeSelect>
        )}
      </FormField>
      <FormField
        id="contratacion-rango"
        label="Rango de remuneración"
        isRequired
        error={messageFor("rango_invalido")}
      >
        {(control) => (
          <NativeSelect
            {...control}
            value={salaryRange}
            onChange={(event) => setSalaryRange(event.target.value)}
          >
            <option value="">Elige una opción</option>
            {SALARY_RANGES.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </NativeSelect>
        )}
      </FormField>
      <Button type="submit" size="lg">
        Registrar contratación
      </Button>
      <ConfirmDialog
        isOpen={isConfirming}
        onOpenChange={setIsConfirming}
        title="¿Registrar la contratación?"
        description={`La postulación pasa a «Contratada» y no se puede deshacer. Si con esta persona se cubren las ${job.openings === 1 ? "plaza" : `${job.openings} plazas`}, la vacante se cierra y el resto de postulantes recibe el aviso.`}
        confirmLabel="Sí, registrar"
        onConfirm={handleConfirm}
      />
    </form>
  );
}

export function DiscardForm({
  application,
  user,
}: {
  readonly application: Application;
  readonly user: User;
}) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState<AtsError | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);

  function handleConfirm() {
    setIsConfirming(false);
    setError(
      report(
        rejectApplication(application.id, user.id, reason),
        "Postulación descartada. El candidato verá el motivo.",
        ["motivo_requerido"],
      ),
    );
  }

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (!reason) {
          setError("motivo_requerido");
          event.currentTarget.querySelector("select")?.focus();
          return;
        }
        setIsConfirming(true);
      }}
      className="space-y-4"
    >
      <FormField
        id="descarte-motivo"
        label="Motivo"
        hint="El candidato verá este motivo en su postulación."
        isRequired
        error={error === "motivo_requerido" ? applicationMessage(error) : null}
      >
        {(control) => (
          <NativeSelect
            {...control}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          >
            <option value="">Elige un motivo</option>
            {DISCARD_REASONS.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </NativeSelect>
        )}
      </FormField>
      <Button type="submit" variant="outline" size="lg">
        Descartar postulación
      </Button>
      <ConfirmDialog
        isOpen={isConfirming}
        onOpenChange={setIsConfirming}
        title="¿Descartar esta postulación?"
        description={`Motivo: ${reason}. El proceso de esta persona termina y no se puede reabrir.`}
        confirmLabel="Sí, descartar"
        onConfirm={handleConfirm}
        isDestructive
      />
    </form>
  );
}
