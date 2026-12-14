"use client";

import { useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { Job, JobDecision } from "@/shared/domain/types";
import { formatMoney } from "@/shared/format";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { FormField, focusFirstInvalid } from "@/shared/ui/form-field";
import { NativeSelect } from "@/shared/ui/native-select";
import { KIND_LABEL, MODE_LABEL } from "../labels";
import { jobDecisionErrors, SKILL_LEVEL_LABEL, type JobDecisionErrors } from "../publication";
import { reviewJobPublication } from "../publication-actions";

const DECISIONS: Record<JobDecision, { action: string; result: string; detail: string }> = {
  publicada: { action: "Publicar", result: "Vacante publicada.", detail: "La vacante podrá recibir postulaciones desde la fecha de inicio." },
  observada: { action: "Observar", result: "Vacante observada.", detail: "La empresa verá el motivo y podrá corregir la vacante para reenviarla." },
  rechazada: { action: "Rechazar", result: "Vacante rechazada.", detail: "La empresa verá el motivo. La vacante dejará la cola de revisión." },
};
const DATE_FORMAT = new Intl.DateTimeFormat("es-EC", { timeZone: "America/Guayaquil", dateStyle: "short" });

export function JobCuration({ job, onSuccess }: { readonly job: Job; readonly onSuccess: (message: string) => void }) {
  const [decision, setDecision] = useState<JobDecision | "">("");
  const [reason, setReason] = useState("");
  const [errors, setErrors] = useState<JobDecisionErrors>({});
  const [message, setMessage] = useState("");
  const [isConfirming, setIsConfirming] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const current = decision ? DECISIONS[decision] : null;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = jobDecisionErrors(decision, reason);
    setErrors(fields);
    setMessage("");
    if (fields.decision || fields.reason) {
      requestAnimationFrame(() => focusFirstInvalid(form.current));
      return;
    }
    setIsConfirming(true);
  }

  function confirm() {
    setIsConfirming(false);
    if (!decision) return;
    const result = reviewJobPublication(job.id, decision, reason);
    if (result.ok) {
      onSuccess(DECISIONS[decision].result);
    } else {
      setMessage(result.error.message);
      if (result.error.fields) {
        setErrors(result.error.fields);
        requestAnimationFrame(() => focusFirstInvalid(form.current));
      }
    }
  }

  const details = [
    ["Tipo y plazas", `${KIND_LABEL[job.kind]} · ${job.openings}`],
    ["Área", job.area],
    ["Carreras", job.careers.join(", ")],
    ["Formación", job.minEducation],
    ["Experiencia", job.minExperience],
    ["Competencias", job.skills.map((item) => `${item.skill} (${SKILL_LEVEL_LABEL[item.level]}, ${item.isMandatory ? "obligatoria" : "deseable"})`).join(", ") || "Sin competencias adicionales"],
    ["Modalidad y cantón", `${MODE_LABEL[job.mode]} · ${job.canton}`],
    ["Contrato y jornada", `${job.contractType} · ${job.schedule}`],
    ["Salario", `${formatMoney(job.salaryMin)} a ${formatMoney(job.salaryMax)}${job.isSalaryHidden ? " (a convenir para visitantes)" : ""}`],
    ["Inicio de postulaciones", job.opensAt ? DATE_FORMAT.format(new Date(job.opensAt)) : "Al publicar"],
    ["Cierre de postulaciones", DATE_FORMAT.format(new Date(job.closesAt))],
  ];

  return <div className="space-y-4 border-t bg-muted/30 p-4 md:p-5">
    <h3 className="text-lg font-bold">Datos de la vacante</h3>
    <p className="wrap-anywhere whitespace-pre-wrap">{job.description}</p>
    <dl className="grid gap-3 wrap-anywhere sm:grid-cols-2">
      {details.map(([label, value]) => <div key={label}><dt className="font-medium">{label}</dt><dd className="text-muted-foreground">{value}</dd></div>)}
    </dl>
    {job.reviews?.at(-1) && <p className="wrap-anywhere"><strong>Motivo anterior:</strong> {job.reviews.at(-1)?.reason}</p>}
    <form ref={form} noValidate onSubmit={submit} className="max-w-xl space-y-4">
      <FormField id={`decidir-vacante-${job.id}`} label="Decisión" error={errors.decision ?? null} isRequired>
        {(control) => <NativeSelect {...control} value={decision} onChange={(event) => { setDecision(event.target.value as JobDecision | ""); setErrors({ ...errors, decision: undefined }); setMessage(""); }}>
          <option value="">Selecciona una decisión</option>
          {Object.entries(DECISIONS).map(([value, item]) => <option key={value} value={value}>{item.action}</option>)}
        </NativeSelect>}
      </FormField>
      <FormField id={`motivo-vacante-${job.id}`} label="Motivo de la decisión" error={errors.reason ?? null} hint="La empresa verá tu motivo. Escribe entre 10 y 600 caracteres." isRequired>
        {(control) => <Textarea {...control} value={reason} rows={3} onChange={(event) => { setReason(event.target.value); setErrors({ ...errors, reason: undefined }); setMessage(""); }} />}
      </FormField>
      {message && <p role="alert" className="text-destructive">{message}</p>}
      <Button type="submit">Registrar decisión</Button>
    </form>
    {current && <ConfirmDialog isOpen={isConfirming} onOpenChange={setIsConfirming} title={`¿${current.action} esta vacante?`} description={current.detail} confirmLabel="Confirmar" onConfirm={confirm} isDestructive={decision === "rechazada"} />}
  </div>;
}
