"use client";

import { useLayoutEffect, useRef, useState, type SubmitEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  ACADEMIC_STATUS_LABEL,
  AVAILABILITY_LABEL,
  DESIRED_JOB_TYPES,
  EXPERIENCE_KINDS,
  LANGUAGE_LEVELS,
  LANGUAGES,
  MANABI_CANTONS,
  PROVINCES,
  SKILL_LEVEL_LABEL,
  SOFT_SKILLS,
  TECHNICAL_SKILLS,
  ULEAM_CAREERS,
} from "@/shared/domain/catalogs";
import type { AcademicStatus, Availability, Id, SkillLevel, User } from "@/shared/domain/types";
import { formatDate } from "@/shared/format";
import type { Database } from "@/shared/storage/database";
import { getDatabase, useDatabase } from "@/shared/storage/store";
import { CheckboxGroup } from "@/shared/ui/checkbox-group";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { FieldErrorText, FormField, focusFirstInvalid } from "@/shared/ui/form-field";
import { NativeSelect } from "@/shared/ui/native-select";
import { useTouchedFields } from "@/shared/ui/use-touched-fields";
import type { FieldError } from "@/shared/validation/rules";
import { candidateMessage, saveProfile, withdrawProfileVisibility } from "../actions";
import {
  ACHIEVEMENTS_LIMITS,
  PROFILE_SECTIONS,
  SECTION_TITLE,
  SUMMARY_LIMITS,
  availabilityErrors,
  computeProfileCompletion,
  educationErrors,
  experienceErrors,
  isChangeValid,
  missingApplicationSections,
  personalErrors,
  profileInputs,
  sectionChange,
  skillsErrors,
  type ExperienceInput,
  type ProfileInputs,
  type ProfileSection,
} from "../domain";
import { isJobOpen } from "@/features/jobs/labels";
import { CANDIDATE_HOME, safeJobReturnPath } from "../return-path";
import { ProfileProgress, formatSectionList } from "./profile-progress";

interface ExperienceDraft extends ExperienceInput {
  readonly key: string;
}

interface FormState extends Omit<ProfileInputs, "experiencia"> {
  readonly experiencia: {
    readonly hasNoExperience: boolean;
    readonly experiences: readonly ExperienceDraft[];
  };
  readonly wantsVisibility: boolean;
}

const LAST_STEP = PROFILE_SECTIONS.length - 1;
const EMPTY_EXPERIENCE: ExperienceInput = {
  organization: "",
  position: "",
  kind: "",
  startDate: "",
  endDate: "",
  isCurrent: false,
  achievements: "",
};
const LEVEL_OPTIONS = Object.entries(SKILL_LEVEL_LABEL).map(([value, label]) => [value, `Nivel ${label}`] as const);
const LANGUAGE_LEVEL_OPTIONS = LANGUAGE_LEVELS.map((level) => [level, `Nivel ${level}`] as const);
const DATE_HINT = "Escribe dd/mm/aaaa, por ejemplo 14/03/2001.";

function initialForm(inputs: ProfileInputs): FormState {
  const { experiences, hasNoExperience } = inputs.experiencia;
  const drafts = experiences.map((item, index) => ({ ...item, key: `exp-${index}` }));
  return {
    ...inputs,
    experiencia: {
      hasNoExperience,
      // Sin experiencias guardadas se ofrece una en blanco; «Todavía no tengo experiencia» la ignora.
      experiences: drafts.length > 0 || hasNoExperience ? drafts : [{ ...EMPTY_EXPERIENCE, key: "exp-0" }],
    },
    wantsVisibility: false,
  };
}

// Punto de partida del asistente: los datos guardados y la primera sección incompleta.
function startingPoint(db: Database, userId: Id, now: Date): { readonly form: FormState; readonly step: number } {
  const profile = db.candidates.find((item) => item.userId === userId);
  const first = computeProfileCompletion(db, userId, now).missing[0];
  return {
    form: initialForm(profileInputs(profile)),
    step: first ? PROFILE_SECTIONS.indexOf(first) : 0,
  };
}

function savedTime(): string {
  return new Date().toLocaleTimeString("es-EC", { hour: "2-digit", minute: "2-digit" });
}

function focusById(id: string) {
  requestAnimationFrame(() => document.getElementById(id)?.focus());
}

// Una experiencia en blanco (la que se ofrece sin experiencias guardadas) no cuenta como dato que se pierde.
function hasContent(item: ExperienceInput): boolean {
  return (Object.keys(EMPTY_EXPERIENCE) as (keyof ExperienceInput)[]).some((name) => item[name] !== EMPTY_EXPERIENCE[name]);
}

function experiencesToRemoveText(count: number): string {
  return count === 1
    ? "Tienes 1 experiencia. Se borrará de tu perfil al guardar este paso; hasta entonces puedes desmarcar la casilla para conservarla."
    : `Tienes ${count} experiencias. Se borrarán de tu perfil al guardar este paso; hasta entonces puedes desmarcar la casilla para conservarlas.`;
}

export function ProfileForm({ user }: { readonly user: User }) {
  const router = useRouter();
  const requestedReturn = safeJobReturnPath(useSearchParams().get("volver"));
  const formRef = useRef<HTMLFormElement>(null);
  const consentCheckboxRef = useRef<HTMLElement>(null);
  const noExperienceRef = useRef<HTMLElement>(null);
  const nextKey = useRef(0);
  const db = useDatabase();
  const userId = user.id;
  const now = new Date();
  // Vacante desde la que llegó la persona: al terminar vuelve a ella, solo si existe y sigue recibiendo postulaciones
  // (la misma regla del panel de postulación); si no, el asistente se comporta como siempre.
  const returnJob = requestedReturn ? db.jobs.find((job) => `/vacantes/${job.id}` === requestedReturn) : undefined;
  const returnPath = returnJob && isJobOpen(returnJob, now) ? requestedReturn : null;
  const profile = db.candidates.find((item) => item.userId === userId);
  const completion = computeProfileCompletion(db, userId, now);
  const consent = completion.visibilityConsent;

  const [start] = useState(() => startingPoint(db, userId, now));
  const [form, setForm] = useState<FormState>(start.form);
  const [step, setStep] = useState(start.step);
  const [attempted, setAttempted] = useState<ReadonlySet<ProfileSection>>(new Set());
  const { touched, touch, resetTouched, holdWhilePressed } = useTouchedFields();
  const [serverError, setServerError] = useState<string | null>(null);
  const [cedulaTaken, setCedulaTaken] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [isConfirmingRevoke, setIsConfirmingRevoke] = useState(false);
  const [isConfirmingNoExperience, setIsConfirmingNoExperience] = useState(false);

  // Next.js deja esta ruta montada y oculta (Activity) al navegar, con su estado. Como indica la guía
  // «Preserving UI state», la limpieza de useLayoutEffect corre al ocultarla: ahí se descarta el borrador
  // para que, al volver, el asistente retome desde la base, en la primera sección incompleta y sin errores viejos.
  useLayoutEffect(
    () => () => {
      const fresh = startingPoint(getDatabase(), userId, new Date());
      setForm(fresh.form);
      setStep(fresh.step);
      setAttempted(new Set());
      resetTouched();
      setServerError(null);
      setCedulaTaken(null);
      setSavedAt(null);
      setIsConfirmingRevoke(false);
      setIsConfirmingNoExperience(false);
    },
    [userId, resetTouched],
  );

  const section = PROFILE_SECTIONS[step] ?? "personal";
  const errors = {
    personal: personalErrors(form.personal, now),
    formacion: educationErrors(form.formacion, now),
    competencias: skillsErrors(form.competencias),
    experiencia: experienceErrors(form.experiencia, now),
    disponibilidad: availabilityErrors(form.disponibilidad),
  };
  const isStepValid = (item: ProfileSection) => isChangeValid(sectionChange(form, item), now);
  const shown = (item: ProfileSection, key: string, error: FieldError | undefined): FieldError =>
    attempted.has(item) || touched.has(key) ? (error ?? null) : null;
  const missingToApply = returnPath ? missingApplicationSections(db, userId, now) : [];
  // Lo que se pierde al marcar «Todavía no tengo experiencia»: la lista del paso o, si se vació, lo guardado.
  const filledDrafts = form.experiencia.experiences.filter(hasContent).length;
  const experiencesToRemove = filledDrafts > 0 ? filledDrafts : (profile?.experiences.length ?? 0);

  // Cualquier cambio deja de estar guardado: se quitan el error anterior y el «Guardado a las …».
  function markEdited() {
    setServerError(null);
    setSavedAt(null);
  }

  function update<S extends keyof FormState>(key: S, change: Partial<FormState[S]> | FormState[S]) {
    setForm((current) => ({
      ...current,
      [key]: typeof change === "object" ? { ...(current[key] as object), ...change } : change,
    }));
    markEdited();
  }

  function updateExperiences(change: (items: readonly ExperienceDraft[]) => readonly ExperienceDraft[]) {
    setForm((current) => ({
      ...current,
      experiencia: { ...current.experiencia, experiences: change(current.experiencia.experiences) },
    }));
    markEdited();
  }

  function setNoExperience(isChecked: boolean) {
    if (isChecked && experiencesToRemove > 0) setIsConfirmingNoExperience(true);
    else update("experiencia", { hasNoExperience: isChecked });
  }

  function confirmNoExperience() {
    setIsConfirmingNoExperience(false);
    update("experiencia", { hasNoExperience: true });
  }

  function updateExperience(key: string, change: Partial<ExperienceInput>) {
    updateExperiences((items) => items.map((item) => (item.key === key ? { ...item, ...change } : item)));
  }

  function addExperience() {
    const key = `exp-nueva-${++nextKey.current}`;
    updateExperiences((items) => [...items, { ...EMPTY_EXPERIENCE, key }]);
    focusById(`perfil-${key}-organization`);
  }

  function removeExperience(key: string) {
    updateExperiences((items) => items.filter((item) => item.key !== key));
    focusById("perfil-agregar-experiencia");
  }

  function goToStep(index: number) {
    setStep(index);
    setServerError(null);
    focusById("paso-titulo");
  }

  // Valida el paso actual, lo guarda en la base y devuelve si se pudo.
  function saveCurrentStep(grantVisibility: boolean): boolean {
    setAttempted((current) => new Set(current).add(section));
    if (!isStepValid(section)) {
      requestAnimationFrame(() => focusFirstInvalid(formRef.current));
      return false;
    }
    const result = saveProfile(user.id, sectionChange(form, section), { grantVisibility });
    if (!result.ok) {
      if (result.error === "cedula_registrada") {
        setCedulaTaken(candidateMessage(result.error));
        focusById("perfil-cedula");
      } else {
        setServerError(candidateMessage(result.error));
      }
      return false;
    }
    if (grantVisibility) update("wantsVisibility", false);
    setServerError(null);
    setSavedAt(savedTime());
    return true;
  }

  function goNext() {
    if (saveCurrentStep(false)) goToStep(step + 1);
  }

  function saveForLater() {
    const grantVisibility = step === LAST_STEP && form.wantsVisibility;
    if (saveCurrentStep(grantVisibility) && grantVisibility) {
      toast.success("Autorizaste que las empresas vean tu perfil.");
    }
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (step < LAST_STEP) return goNext();
    const pending = PROFILE_SECTIONS.slice(0, LAST_STEP).filter((item) => !isStepValid(item));
    if (pending.length > 0) {
      setServerError(
        `Hay campos por corregir en pasos anteriores (${pending.map((item) => SECTION_TITLE[item]).join(", ")}). Vuelve atrás y revisa los marcados.`,
      );
      return;
    }
    const willBeVisible = form.wantsVisibility || consent !== null;
    if (!saveCurrentStep(form.wantsVisibility)) return;
    toast.success(
      willBeVisible
        ? "Tu perfil está completo y visible para las empresas."
        : "Tu perfil está completo. Las empresas no lo verán hasta que autorices su visibilidad.",
    );
    router.push(returnPath ?? CANDIDATE_HOME);
  }

  function handleRevoke() {
    setIsConfirmingRevoke(false);
    const result = withdrawProfileVisibility(user.id);
    if (result.ok) toast.success("Retiraste la autorización. Las empresas ya no verán tu perfil en sus búsquedas.");
    else toast.error(candidateMessage(result.error));
  }

  const textField = (props: {
    readonly section: ProfileSection;
    readonly id: string;
    readonly label: string;
    readonly value: string;
    readonly error: FieldError | undefined;
    readonly onChange: (value: string) => void;
    readonly hint?: string;
    readonly isRequired?: boolean;
    readonly type?: string;
    readonly inputMode?: "numeric" | "tel" | "url";
    readonly autoComplete?: string;
    readonly maxLength?: number;
    readonly isMultiline?: boolean;
  }) => (
    <FormField
      id={props.id}
      label={props.label}
      {...(props.hint ? { hint: props.hint } : {})}
      error={shown(props.section, props.id, props.error)}
      isRequired={props.isRequired ?? true}
    >
      {(control) =>
        props.isMultiline ? (
          <Textarea
            {...control}
            maxLength={props.maxLength}
            value={props.value}
            onChange={(event) => props.onChange(event.target.value)}
            onBlur={() => touch(props.id)}
          />
        ) : (
          <Input
            {...control}
            type={props.type}
            inputMode={props.inputMode}
            autoComplete={props.autoComplete ?? "off"}
            maxLength={props.maxLength}
            value={props.value}
            onChange={(event) => props.onChange(event.target.value)}
            onBlur={() => touch(props.id)}
          />
        )
      }
    </FormField>
  );

  const selectField = (props: {
    readonly section: ProfileSection;
    readonly id: string;
    readonly label: string;
    readonly value: string;
    readonly error: FieldError | undefined;
    readonly onChange: (value: string) => void;
    readonly options: readonly (readonly [string, string])[];
  }) => (
    <FormField id={props.id} label={props.label} error={shown(props.section, props.id, props.error)} isRequired>
      {(control) => (
        <NativeSelect
          {...control}
          value={props.value}
          onChange={(event) => props.onChange(event.target.value)}
          onBlur={() => touch(props.id)}
        >
          <option value="">Elige una opción</option>
          {props.options.map(([value, title]) => (
            <option key={value} value={value}>
              {title}
            </option>
          ))}
        </NativeSelect>
      )}
    </FormField>
  );

  const levelSelect = (
    label: string,
    value: string,
    options: readonly (readonly [string, string])[],
    onChange: (value: string) => void,
  ) => (
    <NativeSelect aria-label={label} value={value} onChange={(event) => onChange(event.target.value)}>
      {options.map(([option, title]) => (
        <option key={option} value={option}>
          {title}
        </option>
      ))}
    </NativeSelect>
  );

  const { personal, formacion, competencias, experiencia, disponibilidad } = form;
  const experienceListError = shown("experiencia", "perfil-experiencias", errors.experiencia.list);

  return (
    <>
      <div className="space-y-4 rounded-card border bg-card p-5">
        <ProfileProgress completion={completion} />
        {!profile && (
          <p className="text-muted-foreground">
            Aún no tienes perfil. Empieza por tus datos personales: cada paso se guarda al pulsar «Siguiente».
          </p>
        )}
        {returnPath && (
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-muted-foreground">
              {missingToApply.length > 0
                ? `Para postular a la vacante te falta: ${formatSectionList(missingToApply)}.`
                : "Ya puedes postular a la vacante que estabas viendo."}
            </p>
            <Link href={returnPath} className={buttonVariants({ variant: "outline" })}>
              Volver a la vacante
            </Link>
          </div>
        )}
      </div>

      <form ref={formRef} onSubmit={handleSubmit} onPointerDownCapture={holdWhilePressed} noValidate className="space-y-8">
        <ol className="grid grid-cols-5 gap-1.5" aria-label="Pasos del perfil">
          {PROFILE_SECTIONS.map((item, index) => {
            const isDone = index !== step && !completion.missing.includes(item);
            return (
              <li key={item} aria-current={index === step ? "step" : undefined} className="space-y-1.5">
                <span className={cn("block h-1.5 rounded-full", index === step ? "bg-info" : isDone ? "bg-success" : "bg-muted")} />
                {/* En pantallas angostas el nombre del paso queda solo para lectores de pantalla. */}
                <span className={cn("sr-only items-center gap-1 text-sm sm:not-sr-only sm:flex", index === step ? "font-semibold" : "text-muted-foreground")}>
                  {isDone && <Check aria-hidden="true" className="size-4 shrink-0 text-success" />}
                  {SECTION_TITLE[item]}
                  {isDone && <span className="sr-only">(completo)</span>}
                </span>
              </li>
            );
          })}
        </ol>
        <h2 id="paso-titulo" tabIndex={-1} className="text-xl font-semibold outline-none">
          Paso {step + 1} de {PROFILE_SECTIONS.length}: {SECTION_TITLE[section]}
        </h2>

        {section === "personal" && (
          <div className="space-y-6">
            <FormField
              id="perfil-cedula"
              label="Cédula"
              hint="10 dígitos, sin guiones. Ejemplo ficticio: 1301234561."
              error={shown("personal", "perfil-cedula", errors.personal.cedula) ?? cedulaTaken}
              isRequired
            >
              {(control) => (
                <Input
                  {...control}
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={10}
                  value={personal.cedula}
                  onChange={(event) => {
                    update("personal", { cedula: event.target.value });
                    setCedulaTaken(null);
                  }}
                  onBlur={() => touch("perfil-cedula")}
                />
              )}
            </FormField>
            <div className="grid gap-6 sm:grid-cols-2">
              {textField({ section: "personal", id: "perfil-birthDate", label: "Fecha de nacimiento", hint: DATE_HINT, value: personal.birthDate, error: errors.personal.birthDate, onChange: (birthDate) => update("personal", { birthDate }), maxLength: 10 })}
              {textField({ section: "personal", id: "perfil-mobile", label: "Celular", hint: "10 dígitos, empieza con 09.", type: "tel", inputMode: "tel", autoComplete: "tel", value: personal.mobile, error: errors.personal.mobile, onChange: (mobile) => update("personal", { mobile }), maxLength: 13 })}
            </div>
            <div className="grid gap-6 sm:grid-cols-2">
              {selectField({ section: "personal", id: "perfil-province", label: "Provincia", value: personal.province, error: errors.personal.province, onChange: (province) => update("personal", { province, canton: "" }), options: PROVINCES.map((name) => [name, name] as const) })}
              {personal.province === "Manabí"
                ? selectField({ section: "personal", id: "perfil-canton", label: "Cantón", value: personal.canton, error: errors.personal.canton, onChange: (canton) => update("personal", { canton }), options: MANABI_CANTONS.map((name) => [name, name] as const) })
                : textField({ section: "personal", id: "perfil-canton", label: "Cantón", value: personal.canton, error: errors.personal.canton, onChange: (canton) => update("personal", { canton }), maxLength: 60 })}
            </div>
            {textField({ section: "personal", id: "perfil-summary", label: "Resumen profesional", hint: `Cuéntale a las empresas qué sabes hacer y qué buscas. ${personal.summary.trim().length}/${SUMMARY_LIMITS.max} caracteres (mínimo ${SUMMARY_LIMITS.min}).`, value: personal.summary, error: errors.personal.summary, onChange: (summary) => update("personal", { summary }), isMultiline: true })}
            {textField({ section: "personal", id: "perfil-portfolioUrl", label: "Portafolio o LinkedIn", hint: "Debe empezar con https://", isRequired: false, type: "url", inputMode: "url", value: personal.portfolioUrl, error: errors.personal.portfolioUrl, onChange: (portfolioUrl) => update("personal", { portfolioUrl }), maxLength: 200 })}
          </div>
        )}

        {section === "formacion" && (
          <div className="space-y-6">
            {selectField({ section: "formacion", id: "perfil-career", label: "Carrera", value: formacion.career, error: errors.formacion.career, onChange: (career) => update("formacion", { career }), options: ULEAM_CAREERS.map((name) => [name, name] as const) })}
            {selectField({ section: "formacion", id: "perfil-academicStatus", label: "Estado académico", value: formacion.academicStatus, error: errors.formacion.academicStatus, onChange: (academicStatus) => update("formacion", { academicStatus: academicStatus as AcademicStatus | "" }), options: Object.entries(ACADEMIC_STATUS_LABEL) })}
            {formacion.academicStatus === "graduado" && (
              <div className="grid gap-6 sm:grid-cols-2">
                {textField({ section: "formacion", id: "perfil-degreeTitle", label: "Título obtenido", value: formacion.degreeTitle, error: errors.formacion.degreeTitle, onChange: (degreeTitle) => update("formacion", { degreeTitle }), maxLength: 100 })}
                {textField({ section: "formacion", id: "perfil-graduationDate", label: "Fecha de graduación", hint: DATE_HINT, value: formacion.graduationDate, error: errors.formacion.graduationDate, onChange: (graduationDate) => update("formacion", { graduationDate }), maxLength: 10 })}
              </div>
            )}
            <CheckboxGroup
              id="perfil-languages"
              legend="Idiomas además del español"
              hint="Nivel según el Marco Común Europeo: A1 inicial a C2 dominio."
              isRequired={false}
              options={LANGUAGES}
              values={formacion.languages.map((item) => item.language)}
              onChange={(names) =>
                update("formacion", {
                  languages: names.map((language) => formacion.languages.find((item) => item.language === language) ?? { language, level: "A1" }),
                })
              }
              error={shown("formacion", "perfil-languages", errors.formacion.languages)}
              renderDetail={(language) =>
                levelSelect(`Nivel de ${language}`, formacion.languages.find((item) => item.language === language)?.level ?? "A1", LANGUAGE_LEVEL_OPTIONS, (level) =>
                  update("formacion", { languages: formacion.languages.map((item) => (item.language === language ? { language, level } : item)) }),
                )
              }
            />
          </div>
        )}

        {section === "competencias" && (
          <div className="space-y-8">
            <CheckboxGroup
              id="perfil-technicalSkills"
              legend="Competencias técnicas"
              hint="Elige al menos una y su nivel."
              options={TECHNICAL_SKILLS}
              values={competencias.technicalSkills.map((item) => item.skill)}
              onChange={(skills) => {
                update("competencias", {
                  technicalSkills: skills.map((skill) => competencias.technicalSkills.find((item) => item.skill === skill) ?? { skill, level: "basico" }),
                });
                touch("perfil-technicalSkills");
              }}
              error={shown("competencias", "perfil-technicalSkills", errors.competencias.technicalSkills)}
              renderDetail={(skill) =>
                levelSelect(`Nivel de ${skill}`, competencias.technicalSkills.find((item) => item.skill === skill)?.level ?? "basico", LEVEL_OPTIONS, (level) =>
                  update("competencias", {
                    technicalSkills: competencias.technicalSkills.map((item) => (item.skill === skill ? { skill, level: level as SkillLevel } : item)),
                  }),
                )
              }
            />
            <CheckboxGroup
              id="perfil-softSkills"
              legend="Habilidades blandas"
              hint="Elige al menos una."
              options={SOFT_SKILLS}
              values={competencias.softSkills}
              onChange={(softSkills) => {
                update("competencias", { softSkills });
                touch("perfil-softSkills");
              }}
              error={shown("competencias", "perfil-softSkills", errors.competencias.softSkills)}
            />
          </div>
        )}

        {section === "experiencia" && (
          <div className="space-y-6">
            <label className="flex items-center gap-3">
              {/* Con la lista vacía, el error se enlaza a esta casilla para que el foco llegue aquí y lo anuncie. */}
              <Checkbox
                ref={noExperienceRef}
                checked={experiencia.hasNoExperience}
                onCheckedChange={(isChecked) => setNoExperience(isChecked === true)}
                aria-invalid={Boolean(experienceListError)}
                aria-describedby={experienceListError ? "perfil-experiencias-error" : undefined}
              />
              <span className="text-base">Todavía no tengo experiencia</span>
            </label>
            <ConfirmDialog
              isOpen={isConfirmingNoExperience}
              onOpenChange={setIsConfirmingNoExperience}
              title="¿Quitar tus experiencias?"
              description={experiencesToRemoveText(experiencesToRemove)}
              confirmLabel="Sí, quitar"
              onConfirm={confirmNoExperience}
              focusAfterConfirm={() => noExperienceRef.current}
              isDestructive
            />
            {experiencia.hasNoExperience ? (
              <p className="rounded-card bg-muted p-5 text-muted-foreground">
                No pasa nada: muchas vacantes de prácticas y primer empleo no piden experiencia. Tus competencias y tu formación hablan por ti.
              </p>
            ) : (
              <>
                {experiencia.experiences.map((item, index) => {
                  const base = `perfil-${item.key}`;
                  const itemErrors = errors.experiencia.items[index] ?? {};
                  const field = (name: keyof ExperienceInput) => `${base}-${name}`;
                  return (
                    <div key={item.key} role="group" aria-labelledby={`${base}-titulo`} className="space-y-6 rounded-card border bg-card p-5">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <h3 id={`${base}-titulo`} className="text-lg font-semibold">
                          Experiencia {index + 1}
                        </h3>
                        <Button type="button" variant="ghost" onClick={() => removeExperience(item.key)} aria-label={`Quitar experiencia ${index + 1}`}>
                          <Trash2 aria-hidden="true" />
                          Quitar
                        </Button>
                      </div>
                      {textField({ section: "experiencia", id: field("organization"), label: "Organización", value: item.organization, error: itemErrors.organization, onChange: (organization) => updateExperience(item.key, { organization }), maxLength: 100 })}
                      {textField({ section: "experiencia", id: field("position"), label: "Cargo", value: item.position, error: itemErrors.position, onChange: (position) => updateExperience(item.key, { position }), maxLength: 80 })}
                      {selectField({ section: "experiencia", id: field("kind"), label: "Tipo de experiencia", value: item.kind, error: itemErrors.kind, onChange: (kind) => updateExperience(item.key, { kind }), options: EXPERIENCE_KINDS.map((name) => [name, name] as const) })}
                      <div className="grid gap-6 sm:grid-cols-2">
                        {textField({ section: "experiencia", id: field("startDate"), label: "Fecha de inicio", hint: "dd/mm/aaaa", value: item.startDate, error: itemErrors.startDate, onChange: (startDate) => updateExperience(item.key, { startDate }), maxLength: 10 })}
                        {!item.isCurrent &&
                          textField({ section: "experiencia", id: field("endDate"), label: "Fecha de fin", hint: "dd/mm/aaaa", value: item.endDate, error: itemErrors.endDate, onChange: (endDate) => updateExperience(item.key, { endDate }), maxLength: 10 })}
                      </div>
                      <label className="flex items-center gap-3">
                        <Checkbox
                          checked={item.isCurrent}
                          onCheckedChange={(isChecked) => updateExperience(item.key, { isCurrent: isChecked === true, endDate: "" })}
                        />
                        <span className="text-base">Trabajo aquí actualmente</span>
                      </label>
                      {textField({ section: "experiencia", id: field("achievements"), label: "Logros", hint: `Qué lograste o aprendiste. ${item.achievements.trim().length}/${ACHIEVEMENTS_LIMITS.max} caracteres.`, isRequired: false, isMultiline: true, value: item.achievements, error: itemErrors.achievements, onChange: (achievements) => updateExperience(item.key, { achievements }) })}
                    </div>
                  );
                })}
                {experienceListError && (
                  <FieldErrorText id="perfil-experiencias-error" role="alert">
                    {experienceListError}
                  </FieldErrorText>
                )}
                <Button id="perfil-agregar-experiencia" type="button" variant="outline" onClick={addExperience}>
                  <Plus aria-hidden="true" />
                  Agregar experiencia
                </Button>
              </>
            )}
          </div>
        )}

        {section === "disponibilidad" && (
          <div className="space-y-8">
            {selectField({ section: "disponibilidad", id: "perfil-availability", label: "Disponibilidad", value: disponibilidad.availability, error: errors.disponibilidad.availability, onChange: (availability) => update("disponibilidad", { availability: availability as Availability | "" }), options: Object.entries(AVAILABILITY_LABEL) })}
            <CheckboxGroup
              id="perfil-desiredJobTypes"
              legend="Tipos de empleo que buscas"
              hint="Elige al menos uno."
              options={DESIRED_JOB_TYPES}
              values={disponibilidad.desiredJobTypes}
              onChange={(desiredJobTypes) => {
                update("disponibilidad", { desiredJobTypes });
                touch("perfil-desiredJobTypes");
              }}
              error={shown("disponibilidad", "perfil-desiredJobTypes", errors.disponibilidad.desiredJobTypes)}
            />
            {consent ? (
              <div className="space-y-4 rounded-card border bg-card p-5">
                <p>
                  El {formatDate(consent.grantedAt)} autorizaste que las empresas verificadas vean tu perfil, según la versión{" "}
                  {consent.version} de la política de privacidad. Puedes retirar esta autorización cuando quieras.
                </p>
                <Button type="button" variant="outline" onClick={() => setIsConfirmingRevoke(true)}>
                  Retirar autorización
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-start gap-3">
                  <Checkbox
                    ref={consentCheckboxRef}
                    id="perfil-visibilidad"
                    checked={form.wantsVisibility}
                    onCheckedChange={(isChecked) => update("wantsVisibility", isChecked === true)}
                    aria-describedby="perfil-visibilidad-ayuda"
                    className="mt-0.5"
                  />
                  <label htmlFor="perfil-visibilidad" className="text-base leading-snug">
                    Autorizo que las empresas verificadas vean mi perfil y me contacten por vacantes, según la{" "}
                    <Link href="/privacidad" target="_blank" className="font-medium text-primary underline underline-offset-4">
                      política de privacidad
                    </Link>{" "}
                    <span className="text-muted-foreground">(versión {db.settings.privacyVersion}; se abre en otra pestaña)</span>
                  </label>
                </div>
                <p id="perfil-visibilidad-ayuda" className="text-sm text-muted-foreground">
                  Es opcional y puedes retirarla cuando quieras. Sin ella tu perfil puede estar completo, pero no será visible para las
                  empresas; solo lo verán aquellas a las que te postules.
                </p>
              </div>
            )}
            {/* Fuera del panel para seguir montado al retirar: así puede dejar el foco en la casilla que aparece. */}
            <ConfirmDialog
              isOpen={isConfirmingRevoke}
              onOpenChange={setIsConfirmingRevoke}
              title="¿Retirar la autorización?"
              description="Las empresas dejarán de ver tu perfil en sus búsquedas. Las postulaciones que ya enviaste no cambian y puedes volver a autorizar cuando quieras."
              confirmLabel="Sí, retirar"
              onConfirm={handleRevoke}
              // Sin casilla (no se pudo retirar), null devuelve el foco al botón «Retirar autorización», que sigue ahí.
              focusAfterConfirm={() => consentCheckboxRef.current}
              isDestructive
            />
          </div>
        )}

        {serverError && (
          <p role="alert" className="rounded-control bg-destructive/10 p-3 text-destructive">
            {serverError}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3">
          {step > 0 && (
            <Button type="button" variant="outline" size="lg" onClick={() => goToStep(step - 1)}>
              Atrás
            </Button>
          )}
          {/* Keys distintas: si React reutilizara el mismo <button>, el clic en «Siguiente» terminaría enviando el último paso. */}
          {step < LAST_STEP ? (
            <Button key="siguiente" type="button" size="lg" onClick={goNext}>
              Siguiente
            </Button>
          ) : (
            <Button key="guardar" type="submit" size="lg">
              Guardar perfil
            </Button>
          )}
          <Button type="button" variant="ghost" size="lg" onClick={saveForLater}>
            Guardar y seguir después
          </Button>
          <span role="status" className="text-sm text-muted-foreground">
            {savedAt ? `Guardado a las ${savedAt}` : ""}
          </span>
        </div>
      </form>
    </>
  );
}
