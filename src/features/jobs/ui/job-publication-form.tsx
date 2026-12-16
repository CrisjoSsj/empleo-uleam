"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { RequireRole } from "@/features/auth/session";
import { CONTRACT_TYPES, MANABI_CANTONS, TECHNICAL_SKILLS, ULEAM_CAREERS } from "@/shared/domain/catalogs";
import type { Job, RequiredSkill, SkillLevel, User } from "@/shared/domain/types";
import { formatMoney } from "@/shared/format";
import { useDatabase } from "@/shared/storage/store";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { FormField, focusFirstInvalid } from "@/shared/ui/form-field";
import { NativeSelect } from "@/shared/ui/native-select";
import { PageBody, PageHero } from "@/shared/ui/page-shell";
import { JOB_STATUS, StatusBadge } from "@/shared/ui/status";
import { KIND_LABEL, MODE_LABEL } from "../labels";
import { approvedJobCompany, canEditJob, NOT_APPROVED, PUBLICATION_DECLARATION, SKILL_LEVEL_LABEL, validateJob, type JobFieldErrors, type JobInput, type JobSaveAction } from "../publication";
import { saveJobPublication } from "../publication-actions";

const STEPS = [
  { name: "Datos de la vacante", fields: ["title", "area", "kind", "openings", "description"] },
  { name: "Requisitos", fields: ["careers", "minEducation", "minExperience", "skills"] },
  { name: "Condiciones y fechas", fields: ["mode", "canton", "contractType", "schedule", "salaryMin", "salaryMax", "opensOn", "closesOn", "confirmsPublication"] },
] as const satisfies readonly { readonly name: string; readonly fields: readonly (keyof JobInput)[] }[];

const DATE_FORMAT = new Intl.DateTimeFormat("es-EC", { timeZone: "America/Guayaquil", day: "2-digit", month: "2-digit", year: "numeric" });
const FIELD_CHECKBOX = "size-6 shrink-0 cursor-pointer accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

function initialInput(job?: Job): JobInput {
  const opensAt = job?.opensAt ?? job?.publishedAt;
  return {
    title: job?.title ?? "", area: job?.area ?? "", kind: job?.kind ?? "", openings: job ? String(job.openings) : "1",
    description: job?.description ?? "", careers: job?.careers ?? [], minEducation: job?.minEducation ?? "",
    minExperience: job?.minExperience ?? "", skills: job?.skills ?? [], mode: job?.mode ?? "", canton: job?.canton ?? "",
    contractType: job?.contractType ?? "", schedule: job?.schedule ?? "", salaryMin: job?.salaryMin.toFixed(2) ?? "",
    salaryMax: job?.salaryMax.toFixed(2) ?? "", isSalaryHidden: job?.isSalaryHidden ?? false,
    opensOn: opensAt ? DATE_FORMAT.format(new Date(opensAt)) : "",
    closesOn: job ? DATE_FORMAT.format(new Date(job.closesAt)) : "", confirmsPublication: false,
  };
}

function draftKey(userId: string) {
  return `empleo-uleam:borrador-vacante:${userId}`;
}

/** Lo escrito en una vacante nueva que aún no se guarda. La declaración se acepta al enviar. */
function readDraft(userId: string): JobInput | undefined {
  try {
    const raw = window.localStorage.getItem(draftKey(userId));
    return raw ? { ...initialInput(), ...(JSON.parse(raw) as Partial<JobInput>), confirmsPublication: false } : undefined;
  } catch {
    return undefined;
  }
}

function PublicationUnavailable({ title, detail }: { readonly title: string; readonly detail: string }) {
  return <><PageHero width="narrow" title={title} /><PageBody width="narrow">
    <p>{detail}</p><Link href="/empresa" className={buttonVariants()}>Volver a mis vacantes</Link>
  </PageBody></>;
}

function JobForm({ job, minimum, userId }: { readonly job: Job | undefined; readonly minimum: number; readonly userId: string }) {
  const [draft] = useState(() => (job ? undefined : readDraft(userId)));
  const [input, setInput] = useState(() => draft ?? initialInput(job));
  const [isRecovered, setIsRecovered] = useState(draft !== undefined);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<JobFieldErrors>({});
  const [message, setMessage] = useState("");
  const [career, setCareer] = useState("");
  const [skill, setSkill] = useState("");
  const [level, setLevel] = useState<SkillLevel>("basico");
  const [requirement, setRequirement] = useState<"deseable" | "obligatoria">("deseable");
  const [isConfirming, setIsConfirming] = useState(false);
  const [saved, setSaved] = useState<{ job: Job; action: JobSaveAction }>();
  const form = useRef<HTMLFormElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const isLast = step === STEPS.length - 1;

  function update<K extends keyof JobInput>(field: K, value: JobInput[K]) {
    setInput((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setMessage("");
  }

  useEffect(() => {
    if (job || saved) return;
    try {
      if (JSON.stringify(input) === JSON.stringify(initialInput())) window.localStorage.removeItem(draftKey(userId));
      else window.localStorage.setItem(draftKey(userId), JSON.stringify(input));
    } catch {
      // Sin almacenamiento disponible el formulario sigue funcionando; solo no se recupera al salir.
    }
  }, [input, job, saved, userId]);

  function discardDraft() {
    setInput(initialInput());
    setErrors({});
    setIsRecovered(false);
    showStep(0);
  }

  function showStep(index: number) {
    setStep(index);
    requestAnimationFrame(() => heading.current?.focus());
  }

  function check(action: JobSaveAction, onlyThisStep = false) {
    const found = validateJob(input, minimum, new Date(), action);
    const invalidIndex = STEPS.findIndex(({ fields }, index) => (!onlyThisStep || step === index) && fields.some((key) => found[key]));
    if (invalidIndex < 0) return true;
    setErrors(found);
    setStep(invalidIndex);
    requestAnimationFrame(() => focusFirstInvalid(form.current));
    return false;
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isLast) {
      if (check("enviar")) setIsConfirming(true);
    } else if (check("guardar", true)) {
      showStep(step + 1);
    }
  }

  function save(action: JobSaveAction) {
    setIsConfirming(false);
    if (!check(action)) return;
    const result = saveJobPublication(input, action, job?.id);
    if (result.ok) {
      if (!job) window.localStorage.removeItem(draftKey(userId));
      setSaved({ job: result.value.job, action });
      requestAnimationFrame(() => heading.current?.focus());
    } else {
      setMessage(result.error.message);
      if (result.error.fields) {
        const fields = result.error.fields;
        setErrors(fields);
        const invalidIndex = STEPS.findIndex((item) => item.fields.some((key) => fields[key]));
        if (invalidIndex >= 0) {
          setStep(invalidIndex);
          requestAnimationFrame(() => focusFirstInvalid(form.current));
        }
      }
    }
  }

  const title = job ? "Editar vacante" : "Nueva vacante";
  if (saved) return <><PageHero width="narrow" title={title} /><PageBody width="narrow">
    <div role="status" className="space-y-4 rounded-card bg-muted p-5 md:p-6">
      <h2 ref={heading} tabIndex={-1} className="text-xl font-bold">{saved.action === "enviar" ? "Vacante enviada a revisión." : saved.job.status === "observada" ? "Cambios guardados." : "Borrador guardado."}</h2>
      <StatusBadge meta={JOB_STATUS[saved.job.status]} />
      <p>{saved.action === "enviar" ? "Consulta el estado y el motivo de la decisión desde el detalle de la vacante." : "Puedes volver al detalle de la vacante para continuar antes de enviarla."}</p>
    </div>
    <div className="flex flex-wrap gap-3">
      <Link href={`/empresa/vacantes/${saved.job.id}`} className={buttonVariants()}>Ver vacante</Link>
      <Link href="/empresa" className={buttonVariants({ variant: "outline" })}>Volver a mis vacantes</Link>
    </div>
  </PageBody></>;

  if (job && !canEditJob(job)) return <PublicationUnavailable title="Vacante sin edición" detail="Solo puedes editar borradores y vacantes observadas. Consulta el estado en tus vacantes." />;

  function textField(field: keyof Pick<JobInput, "title" | "area" | "description" | "openings" | "minEducation" | "minExperience" | "schedule" | "salaryMin" | "salaryMax" | "opensOn" | "closesOn">, label: string, options?: { hint?: string; inputMode?: "numeric" | "decimal" }) {
    return <FormField id={`vacante-${field}`} label={label} {...(options?.hint && { hint: options.hint })} error={errors[field] ?? null} isRequired>
      {(control) => field === "description" ? <Textarea {...control} value={input[field]} rows={5} onChange={(event) => update(field, event.target.value)} />
        : <Input {...control} inputMode={options?.inputMode} value={input[field]} onChange={(event) => update(field, event.target.value)} />}
    </FormField>;
  }

  function selectField<K extends "kind" | "mode" | "canton" | "contractType">(field: K, label: string, options: readonly (readonly [string, string])[]) {
    return <FormField id={`vacante-${field}`} label={label} error={errors[field] ?? null} isRequired>
      {(control) => <NativeSelect {...control} value={input[field]} onChange={(event) => update(field, event.target.value as JobInput[K])}>
        <option value="">Selecciona una opción</option>
        {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
      </NativeSelect>}
    </FormField>;
  }

  function addSkill() {
    if (!skill) return;
    const item: RequiredSkill = { skill, level, isMandatory: requirement === "obligatoria" };
    update("skills", [...input.skills, item]);
    setSkill("");
  }

  return <>
    <PageHero width="narrow" title={title} subtitle="Completa el formulario A.5 para solicitar la publicación." />
    <PageBody width="narrow">
      {job?.status === "observada" && <p className="wrap-anywhere rounded-card bg-muted p-5"><strong>Motivo de curaduría:</strong> {job.reviews?.at(-1)?.reason}</p>}
      {isRecovered && <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-card bg-muted p-5">
        <p>Recuperamos lo que habías escrito.</p>
        <Button type="button" size="sm" variant="outline" onClick={discardDraft}>Empezar de cero</Button>
      </div>}
      <form ref={form} noValidate onSubmit={submit} className="space-y-6">
        <div className="space-y-1">
          <p className="text-muted-foreground">Paso {step + 1} de {STEPS.length}</p>
          <h2 ref={heading} tabIndex={-1} className="text-2xl font-bold outline-none">{STEPS[step]?.name}</h2>
        </div>
        {step === 0 && <>
          {textField("title", "Título de la vacante")}
          {textField("area", "Área")}
          {selectField("kind", "Tipo de vacante", Object.entries(KIND_LABEL))}
          {textField("openings", "Número de plazas", { inputMode: "numeric" })}
          {textField("description", "Descripción", { hint: "Describe las actividades en 20 a 1800 caracteres, sin etiquetas." })}
        </>}
        {step === 1 && <>
          <FormField id="vacante-carreras" label="Carreras ULEAM" isRequired error={errors.careers ?? null} hint="Selecciona una carrera y añádela a la lista.">
            {(control) => <div className="flex flex-wrap gap-2">
              <NativeSelect {...control} value={career} onChange={(event) => setCareer(event.target.value)} className="min-w-0 flex-1 basis-40">
                <option value="">Selecciona una carrera</option>
                {ULEAM_CAREERS.filter((item) => !input.careers.includes(item)).map((item) => <option key={item}>{item}</option>)}
              </NativeSelect>
              <Button type="button" variant="outline" disabled={!career} onClick={() => { update("careers", [...input.careers, career]); setCareer(""); }}>Añadir carrera</Button>
            </div>}
          </FormField>
          {input.careers.length > 0 && <ul aria-label="Carreras seleccionadas" className="space-y-2">{input.careers.map((item) =>
            <li key={item} className="flex flex-wrap items-center justify-between gap-2"><span>{item}</span><Button type="button" size="sm" variant="outline" aria-label={`Quitar ${item}`} onClick={() => update("careers", input.careers.filter((value) => value !== item))}>Quitar</Button></li>
          )}</ul>}
          {textField("minEducation", "Formación mínima")}
          {textField("minExperience", "Experiencia mínima", { hint: "Si no se requiere, escribe «Sin experiencia»." })}
          <fieldset className="min-w-0 space-y-5 rounded-card bg-muted p-5">
            <legend className="float-left mb-5 w-full text-lg font-bold">Competencias técnicas</legend>
            <FormField id="vacante-competencia" label="Competencia" error={errors.skills ?? null}>
              {(control) => <NativeSelect {...control} value={skill} onChange={(event) => setSkill(event.target.value)}>
                <option value="">Selecciona una competencia</option>
                {TECHNICAL_SKILLS.filter((name) => !input.skills.some((item) => item.skill === name)).map((name) => <option key={name}>{name}</option>)}
              </NativeSelect>}
            </FormField>
            <FormField id="vacante-nivel" label="Nivel" isRequired>{(control) => <NativeSelect {...control} value={level} onChange={(event) => setLevel(event.target.value as SkillLevel)}>{Object.entries(SKILL_LEVEL_LABEL).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</NativeSelect>}</FormField>
            <FormField id="vacante-tipo-competencia" label="Tipo de competencia" isRequired>{(control) => <NativeSelect {...control} value={requirement} onChange={(event) => setRequirement(event.target.value as typeof requirement)}><option value="deseable">Deseable</option><option value="obligatoria">Obligatoria</option></NativeSelect>}</FormField>
            <Button type="button" variant="outline" disabled={!skill} onClick={addSkill}>Añadir competencia</Button>
            {input.skills.length > 0 && <ul aria-label="Competencias seleccionadas" className="space-y-2">{input.skills.map((item) =>
              <li key={item.skill} className="flex flex-wrap items-center justify-between gap-2"><span>{item.skill} · {SKILL_LEVEL_LABEL[item.level]} · {item.isMandatory ? "Obligatoria" : "Deseable"}</span><Button type="button" size="sm" variant="outline" aria-label={`Quitar ${item.skill}`} onClick={() => update("skills", input.skills.filter(({ skill }) => skill !== item.skill))}>Quitar</Button></li>
            )}</ul>}
          </fieldset>
        </>}
        {isLast && <>
          {selectField("mode", "Modalidad", Object.entries(MODE_LABEL))}
          {selectField("canton", "Cantón", MANABI_CANTONS.map((item) => [item, item]))}
          {selectField("contractType", "Tipo de contrato", CONTRACT_TYPES.map((item) => [item, item]))}
          {textField("schedule", "Jornada")}
          {textField("salaryMin", "Salario mínimo", { inputMode: "decimal", hint: `Desde el SBU configurado (${formatMoney(minimum)}). Usa hasta 2 decimales con punto o coma.` })}
          {textField("salaryMax", "Salario máximo", { inputMode: "decimal", hint: "Usa el mismo monto si el salario es fijo." })}
          <label className="flex min-h-11 items-center gap-3"><input type="checkbox" className={FIELD_CHECKBOX} checked={input.isSalaryHidden} onChange={(event) => update("isSalaryHidden", event.target.checked)} />Mostrar el salario como «a convenir»</label>
          {textField("opensOn", "Inicio de postulaciones", { hint: "Formato dd/mm/aaaa. Horario de Ecuador continental." })}
          {textField("closesOn", "Cierre de postulaciones", { hint: "Usa dd/mm/aaaa. El cierre debe ser posterior al inicio." })}
          <div className="space-y-2">
            <label className="flex min-h-11 items-center gap-3">
              <input type="checkbox" className={FIELD_CHECKBOX} checked={input.confirmsPublication} aria-invalid={Boolean(errors.confirmsPublication)} aria-describedby={errors.confirmsPublication ? "vacante-confirmacion-error" : undefined} onChange={(event) => update("confirmsPublication", event.target.checked)} />
              {PUBLICATION_DECLARATION}
            </label>
            {errors.confirmsPublication && <p id="vacante-confirmacion-error" className="text-sm text-destructive">{errors.confirmsPublication}</p>}
          </div>
        </>}
        {message && <p role="alert" className="text-destructive">{message}</p>}
        <div className="flex flex-wrap gap-3">
          {step > 0 && <Button type="button" variant="outline" onClick={() => showStep(step - 1)}>Atrás</Button>}
          {isLast && <Button type="button" variant="outline" onClick={() => save("guardar")}>{job?.status === "observada" ? "Guardar cambios" : "Guardar borrador"}</Button>}
          <Button type="submit">{isLast ? "Enviar a revisión" : "Continuar"}</Button>
        </div>
      </form>
      <Link href={job ? `/empresa/vacantes/${job.id}` : "/empresa"} className={buttonVariants({ variant: "outline" })}>Salir del formulario</Link>
    </PageBody>
    <ConfirmDialog isOpen={isConfirming} onOpenChange={setIsConfirming} title="¿Enviar la vacante a revisión?" description="La Unidad de Empleabilidad revisará los datos. Podrás corregirlos si te devuelve una observación." confirmLabel="Confirmar" onConfirm={() => save("enviar")} />
  </>;
}

function CompanyJobPublication({ user, jobId }: { readonly user: User; readonly jobId: string | undefined }) {
  const db = useDatabase();
  const company = approvedJobCompany(db, user.id);
  if (!company) return <PublicationUnavailable title="Publicación no habilitada" detail={NOT_APPROVED} />;
  const job = db.jobs.find((item) => item.id === jobId && item.companyId === company.id);
  if (jobId && !job) return <PublicationUnavailable title="No encontramos esta vacante" detail="Revisa el enlace o regresa al listado de tu empresa." />;
  return <JobForm key={jobId ?? "nueva"} job={job} minimum={db.settings.basicSalary} userId={user.id} />;
}

export function JobPublicationScreen({ jobId }: { readonly jobId?: string }) {
  return <RequireRole role="empresa">{(user) => <CompanyJobPublication user={user} jobId={jobId} />}</RequireRole>;
}
