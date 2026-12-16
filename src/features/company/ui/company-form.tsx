"use client";

import { useRef, useState, type ChangeEvent, type SubmitEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  ECONOMIC_SECTORS,
  MANABI_CANTONS,
  PROVINCES,
} from "@/shared/domain/catalogs";
import type {
  CompanySize,
  Company,
  OrganizationType,
  User,
} from "@/shared/domain/types";
import { useDatabase } from "@/shared/storage/store";
import { CheckboxGroup } from "@/shared/ui/checkbox-group";
import { NativeSelect } from "@/shared/ui/native-select";
import { FormField, focusFirstInvalid } from "@/shared/ui/form-field";
import {
  normalizeEmail,
  validateCedula,
  validateConsent,
  validateEmail,
  validateHttpsUrl,
  validateMobile,
  validatePdfFile,
  validatePersonName,
  validateRequired,
  validateRuc,
  validateText,
  type FieldError,
} from "@/shared/validation/rules";
import { companyMessage, sendCompany } from "../actions";
import type { CompanyInput } from "../domain";

const ORGANIZATION_TYPES: Readonly<Record<OrganizationType, string>> = {
  empresa_privada: "Empresa privada",
  pyme: "Pyme",
  empresa_publica: "Empresa pública",
  institucion_publica: "Institución pública",
  ong: "ONG o fundación",
  emprendimiento: "Emprendimiento",
  organismo_internacional: "Organismo internacional",
};

const SIZES: Readonly<Record<CompanySize, string>> = {
  micro: "Micro (1 a 9 personas)",
  pequena: "Pequeña (10 a 49)",
  mediana: "Mediana (50 a 199)",
  grande: "Grande (200 o más)",
};

type DocKey = "docRuc" | "docAppointment" | "docRepresentative";

interface DocState {
  readonly name: string;
  readonly sizeBytes: number;
}

interface FormState {
  organizationType: OrganizationType | "";
  ruc: string;
  legalName: string;
  tradeName: string;
  sectors: readonly string[];
  size: CompanySize | "";
  employees: string;
  foundedYear: string;
  description: string;
  province: string;
  canton: string;
  address: string;
  phone: string;
  institutionalEmail: string;
  website: string;
  repDocument: string;
  repName: string;
  repPosition: string;
  repEmail: string;
  repMobile: string;
  docs: Readonly<Record<DocKey, DocState | null>>;
  docErrors: Readonly<Record<DocKey, FieldError>>;
  hasAcceptedAuthorization: boolean;
}

type FieldName = Exclude<keyof FormState, "docErrors" | "docs"> | DocKey;

const EMPTY: FormState = {
  organizationType: "",
  ruc: "",
  legalName: "",
  tradeName: "",
  sectors: [],
  size: "",
  employees: "",
  foundedYear: "",
  description: "",
  province: "Manabí",
  canton: "",
  address: "",
  phone: "",
  institutionalEmail: "",
  website: "",
  repDocument: "",
  repName: "",
  repPosition: "",
  repEmail: "",
  repMobile: "",
  docs: { docRuc: null, docAppointment: null, docRepresentative: null },
  docErrors: { docRuc: null, docAppointment: null, docRepresentative: null },
  hasAcceptedAuthorization: false,
};

// A.3.1 a A.3.5: cada paso agrupa sus campos para validar antes de avanzar.
const STEPS = [
  { title: "Organización", fields: ["organizationType", "ruc", "legalName", "tradeName", "sectors", "size", "employees", "foundedYear", "description"] },
  { title: "Ubicación y contacto", fields: ["province", "canton", "address", "phone", "institutionalEmail", "website"] },
  { title: "Representante legal", fields: ["repDocument", "repName", "repPosition", "repEmail", "repMobile"] },
  { title: "Documentos", fields: ["docRuc", "docAppointment", "docRepresentative"] },
  { title: "Revisión y envío", fields: ["hasAcceptedAuthorization"] },
] as const satisfies readonly { title: string; fields: readonly FieldName[] }[];

const LAST_STEP = STEPS.length - 1;
const DOC_LABELS: Readonly<Record<DocKey, string>> = {
  docRuc: "RUC (PDF)",
  docAppointment: "Nombramiento del representante (PDF)",
  docRepresentative: "Cédula del representante (PDF)",
};

function requiredChoice(value: string, label: string): FieldError {
  return value ? null : `Elige ${label}.`;
}

function validatePhone(value: string): FieldError {
  return /^0\d{8,9}$/.test(value.trim())
    ? null
    : "Escribe 9 o 10 dígitos que empiecen con 0, sin espacios ni guiones.";
}

function validateInteger(value: string, label: string, min: number, max: number): FieldError {
  const text = value.trim();
  if (!/^\d+$/.test(text)) return `Escribe ${label} solo con números.`;
  const number = Number(text);
  return number >= min && number <= max ? null : `${label[0]?.toUpperCase()}${label.slice(1)} debe estar entre ${min} y ${max}.`;
}

function validate(form: FormState): Record<FieldName, FieldError> {
  const year = new Date().getFullYear();
  const docError = (key: DocKey): FieldError =>
    form.docErrors[key] ?? (form.docs[key] ? null : "Sube este documento en PDF.");
  return {
    organizationType: requiredChoice(form.organizationType, "el tipo de organización"),
    ruc: validateRuc(form.ruc),
    legalName: validateText(form.legalName, { min: 3, max: 120 }),
    tradeName: validateText(form.tradeName, { min: 2, max: 80 }),
    sectors: form.sectors.length > 0 ? null : "Elige al menos un sector económico.",
    size: requiredChoice(form.size, "el tamaño de la empresa"),
    employees: validateInteger(form.employees, "el número de empleados", 1, 100000),
    foundedYear: validateInteger(form.foundedYear, "el año de fundación", 1900, year),
    description: validateText(form.description, { min: 30, max: 600 }),
    province: requiredChoice(form.province, "la provincia"),
    canton: validateRequired(form.canton, "el cantón"),
    address: validateText(form.address, { min: 5, max: 150 }),
    phone: validatePhone(form.phone),
    institutionalEmail: validateEmail(normalizeEmail(form.institutionalEmail)),
    website: form.website.trim() ? validateHttpsUrl(form.website) : null,
    repDocument: validateCedula(form.repDocument),
    repName: validatePersonName(form.repName),
    repPosition: validateText(form.repPosition, { min: 3, max: 60 }),
    repEmail: validateEmail(normalizeEmail(form.repEmail)),
    repMobile: validateMobile(form.repMobile),
    docRuc: docError("docRuc"),
    docAppointment: docError("docAppointment"),
    docRepresentative: docError("docRepresentative"),
    hasAcceptedAuthorization: validateConsent(form.hasAcceptedAuthorization),
  };
}

function fieldsOf(index: number): readonly FieldName[] {
  return STEPS[index]?.fields ?? [];
}

function draftKey(userId: string): string {
  return `empleo-uleam:borrador-empresa:${userId}`;
}

function formFromCompany(company: Company): FormState {
  return {
    organizationType: company.organizationType,
    ruc: company.ruc,
    legalName: company.legalName,
    tradeName: company.tradeName,
    sectors: company.sectors,
    size: company.size,
    employees: String(company.employees),
    foundedYear: String(company.foundedYear),
    description: company.description,
    province: company.province,
    canton: company.canton,
    address: company.address,
    phone: company.phone,
    institutionalEmail: company.institutionalEmail,
    website: company.website,
    repDocument: company.legalRepresentative.documentNumber,
    repName: company.legalRepresentative.fullName,
    repPosition: company.legalRepresentative.position,
    repEmail: company.legalRepresentative.email,
    repMobile: company.legalRepresentative.mobile,
    docs: {
      docRuc: company.documents.ruc ? { name: company.documents.ruc.name, sizeBytes: company.documents.ruc.sizeBytes } : null,
      docAppointment: company.documents.appointment ? { name: company.documents.appointment.name, sizeBytes: company.documents.appointment.sizeBytes } : null,
      docRepresentative: company.documents.representativeId ? { name: company.documents.representativeId.name, sizeBytes: company.documents.representativeId.sizeBytes } : null,
    },
    docErrors: EMPTY.docErrors,
    hasAcceptedAuthorization: false,
  };
}

export function CompanyForm({ user, existingCompany }: { readonly user: User; readonly existingCompany?: Company }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const { settings } = useDatabase();
  const [form, setForm] = useState<FormState>(() => {
    const recovered = existingCompany ? formFromCompany(existingCompany) : EMPTY;
    try {
      const raw = window.localStorage.getItem(draftKey(user.id));
      const parsed = raw ? (JSON.parse(raw) as Partial<FormState>) : null;
      return parsed ? { ...recovered, ...parsed, hasAcceptedAuthorization: false } : recovered;
    } catch {
      return recovered;
    }
  });
  const [step, setStep] = useState(0);
  const [touched, setTouched] = useState<ReadonlySet<FieldName>>(new Set());
  const [serverError, setServerError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);

  const errors = validate(form);
  const shown = (field: FieldName): FieldError => (touched.has(field) ? errors[field] : null);
  const stepErrors = (index: number): FieldName[] => fieldsOf(index).filter((field) => errors[field]);

  function update<K extends keyof FormState>(field: K, value: FormState[K]) {
    const next = { ...form, [field]: value };
    setForm(next);
    setServerError(null);
    try {
      window.localStorage.setItem(draftKey(user.id), JSON.stringify(next));
    } catch {
      setServerError("No se pudo guardar automáticamente el borrador en este navegador. Usa «Guardar y seguir después».");
    }
  }
  const touch = (field: FieldName) => setTouched((current) => new Set(current).add(field));

  function saveDraft() {
    try {
      window.localStorage.setItem(draftKey(user.id), JSON.stringify(form));
      setSavedAt(new Date().toLocaleTimeString("es-EC", { hour: "2-digit", minute: "2-digit" }));
    } catch {
      setServerError("No se pudo guardar el borrador en este navegador.");
    }
  }

  function goNext() {
    setTouched((current) => new Set([...current, ...fieldsOf(step)]));
    if (stepErrors(step).length > 0) {
      requestAnimationFrame(() => focusFirstInvalid(formRef.current));
      return;
    }
    saveDraft();
    setStep(step + 1);
    requestAnimationFrame(() => document.getElementById("paso-titulo")?.focus());
  }

  function onDocument(key: DocKey, event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const error = validatePdfFile(file);
    setForm((current) => ({
      ...current,
      docs: { ...current.docs, [key]: error ? null : { name: file.name, sizeBytes: file.size } },
      docErrors: { ...current.docErrors, [key]: error },
    }));
    try {
      const next = { ...form, docs: { ...form.docs, [key]: error ? null : { name: file.name, sizeBytes: file.size } }, docErrors: { ...form.docErrors, [key]: error } };
      window.localStorage.setItem(draftKey(user.id), JSON.stringify(next));
    } catch {
      setServerError("No se pudo guardar automáticamente el borrador en este navegador. Usa «Guardar y seguir después».");
    }
    touch(key);
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (step < LAST_STEP) return goNext();
    touch("hasAcceptedAuthorization");
    // El aviso de "pasos anteriores" solo aplica a los pasos 1 a 4; la autorización se explica junto a su casilla.
    const earlierErrors = STEPS.slice(0, LAST_STEP).flatMap((_, index) => stepErrors(index));
    if (earlierErrors.length > 0) {
      setServerError("Hay campos por corregir en pasos anteriores. Vuelve atrás y revisa los marcados.");
      return;
    }
    if (errors.hasAcceptedAuthorization) {
      requestAnimationFrame(() => document.getElementById("empresa-autorizacion")?.focus());
      return;
    }
    const now = new Date().toISOString();
    const doc = (state: DocState | null) => ({ name: state?.name ?? "", sizeBytes: state?.sizeBytes ?? 0, uploadedAt: now });
    const input: CompanyInput = {
      organizationType: form.organizationType as OrganizationType,
      ruc: form.ruc,
      legalName: form.legalName,
      tradeName: form.tradeName,
      sectors: form.sectors,
      size: form.size as CompanySize,
      employees: Number(form.employees),
      foundedYear: Number(form.foundedYear),
      description: form.description.trim(),
      website: form.website.trim(),
      province: form.province,
      canton: form.canton.trim(),
      address: form.address.trim(),
      phone: form.phone.trim(),
      institutionalEmail: normalizeEmail(form.institutionalEmail),
      legalRepresentative: {
        documentNumber: form.repDocument.trim(),
        fullName: form.repName.trim(),
        position: form.repPosition.trim(),
        email: normalizeEmail(form.repEmail),
        mobile: form.repMobile.trim(),
      },
      documents: { ruc: doc(form.docs.docRuc), appointment: doc(form.docs.docAppointment), representativeId: doc(form.docs.docRepresentative) },
      hasAcceptedAuthorization: form.hasAcceptedAuthorization,
    };
    const result = sendCompany(user.id, input);
    if (!result.ok) {
      setServerError(companyMessage(result.error));
      return;
    }
    window.localStorage.removeItem(draftKey(user.id));
    router.push("/empresa");
  }

  const text = (
    field: Exclude<keyof FormState, "docs" | "docErrors" | "sectors" | "hasAcceptedAuthorization">,
    label: string,
    options: { hint?: string; required?: boolean; type?: string; inputMode?: "numeric" | "email" | "tel"; autoComplete?: string; maxLength?: number } = {},
  ) => (
    <FormField id={`empresa-${field}`} label={label} {...(options.hint ? { hint: options.hint } : {})} error={shown(field)} isRequired={options.required ?? true}>
      {(control) => (
        <Input
          {...control}
          type={options.type}
          inputMode={options.inputMode}
          autoComplete={options.autoComplete ?? "off"}
          maxLength={options.maxLength}
          value={form[field]}
          onChange={(event) => update(field, event.target.value as never)}
          onBlur={() => touch(field)}
        />
      )}
    </FormField>
  );

  const select = (
    field: "organizationType" | "size" | "province",
    label: string,
    options: readonly (readonly [string, string])[],
  ) => (
    <FormField id={`empresa-${field}`} label={label} error={shown(field)} isRequired>
      {(control) => (
        <NativeSelect
          {...control}
          value={form[field]}
          onChange={(event) => update(field, event.target.value as never)}
          onBlur={() => touch(field)}
        >
          <option value="">Elige una opción</option>
          {options.map(([value, title]) => (
            <option key={value} value={value}>{title}</option>
          ))}
        </NativeSelect>
      )}
    </FormField>
  );

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-8">
      <ol className="grid grid-cols-5 gap-1.5" aria-label="Pasos del registro">
        {STEPS.map((item, index) => (
          <li key={item.title} aria-current={index === step ? "step" : undefined} className="space-y-1.5">
            <span className={cn("block h-1.5 rounded-full", index < step ? "bg-primary/45" : index === step ? "bg-primary" : "bg-border")} />
            <span className={cn("hidden items-center gap-1 text-sm sm:flex", index === step ? "font-semibold" : "text-muted-foreground")}>
              {index < step && <Check aria-hidden="true" className="size-4 text-primary" />}
              {item.title}
            </span>
          </li>
        ))}
      </ol>
      <h2 id="paso-titulo" tabIndex={-1} className="text-2xl font-bold outline-none">
        Paso {step + 1} de {STEPS.length}: {STEPS[step]?.title}
      </h2>

      {step === 0 && (
        <div className="space-y-6">
          {select("organizationType", "Tipo de organización", Object.entries(ORGANIZATION_TYPES))}
          {text("ruc", "RUC", { hint: "13 dígitos, sin guiones. Ejemplo ficticio: 1391234567001.", inputMode: "numeric", maxLength: 13 })}
          {text("legalName", "Razón social", { maxLength: 120 })}
          {text("tradeName", "Nombre comercial", { maxLength: 80 })}
          <CheckboxGroup
            id="empresa-sectors"
            legend="Sectores económicos"
            options={ECONOMIC_SECTORS}
            values={form.sectors}
            onChange={(sectors) => {
              update("sectors", sectors);
              touch("sectors");
            }}
            error={shown("sectors")}
          />
          <div className="grid gap-6 sm:grid-cols-3">
            {select("size", "Tamaño", Object.entries(SIZES))}
            {text("employees", "Empleados", { inputMode: "numeric", maxLength: 6 })}
            {text("foundedYear", "Año de fundación", { inputMode: "numeric", maxLength: 4 })}
          </div>
          <FormField id="empresa-description" label="Descripción" hint={`${form.description.trim().length}/600 caracteres (mínimo 30)`} error={shown("description")} isRequired>
            {(control) => (
              <Textarea {...control} value={form.description} onChange={(event) => update("description", event.target.value)} onBlur={() => touch("description")} />
            )}
          </FormField>
        </div>
      )}

      {step === 1 && (
        <div className="space-y-6">
          <div className="grid gap-6 sm:grid-cols-2">
            {select("province", "Provincia", PROVINCES.map((name) => [name, name] as const))}
            {form.province === "Manabí" ? (
              <FormField id="empresa-canton" label="Cantón" error={shown("canton")} isRequired>
                {(control) => (
                  <NativeSelect {...control} value={form.canton} onChange={(event) => update("canton", event.target.value)} onBlur={() => touch("canton")}>
                    <option value="">Elige una opción</option>
                    {MANABI_CANTONS.map((name) => <option key={name} value={name}>{name}</option>)}
                  </NativeSelect>
                )}
              </FormField>
            ) : (
              text("canton", "Cantón", { maxLength: 60 })
            )}
          </div>
          {text("address", "Dirección", { maxLength: 150, autoComplete: "street-address" })}
          <div className="grid gap-6 sm:grid-cols-2">
            {text("phone", "Teléfono de la empresa", { type: "tel", inputMode: "tel", hint: "Ejemplo: 052611222", maxLength: 10 })}
            {text("institutionalEmail", "Correo institucional", { type: "email", inputMode: "email", maxLength: 120 })}
          </div>
          {text("website", "Sitio web", { required: false, hint: "Debe empezar con https://", maxLength: 200 })}
        </div>
      )}

      {step === 2 && (
        <div className="space-y-6">
          <p className="text-muted-foreground">Datos de quien responde legalmente por la empresa. Solo la Unidad de Empleabilidad los ve.</p>
          {text("repDocument", "Cédula del representante", { inputMode: "numeric", maxLength: 10 })}
          {text("repName", "Nombres y apellidos", { maxLength: 60, autoComplete: "name" })}
          {text("repPosition", "Cargo", { maxLength: 60 })}
          <div className="grid gap-6 sm:grid-cols-2">
            {text("repEmail", "Correo del representante", { type: "email", inputMode: "email", maxLength: 120 })}
            {text("repMobile", "Celular", { type: "tel", inputMode: "tel", hint: "10 dígitos, empieza con 09", maxLength: 10 })}
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-6">
            <p className="text-muted-foreground">Sube cada documento en PDF de máximo 5 MB. En este prototipo solo se guarda el nombre y el tamaño; usa archivos ficticios.</p>
          {(Object.keys(DOC_LABELS) as DocKey[]).map((key) => (
            <FormField
              key={key}
              id={`empresa-doc-${key}`}
              label={DOC_LABELS[key]}
              error={shown(key)}
              {...(form.docs[key] ? { hint: `Archivo cargado: ${form.docs[key]?.name} (${((form.docs[key]?.sizeBytes ?? 0) / 1048576).toFixed(2)} MB)` } : {})}
              isRequired
            >
              {(control) => (
                <div className="space-y-2">
                  <Input {...control} type="file" accept="application/pdf,.pdf" onChange={(event) => onDocument(key, event)} />
                  {form.docs[key] && <p className="text-sm text-muted-foreground">Documento ya registrado: {form.docs[key]?.name}. El prototipo conserva sus datos, pero no el archivo; vuelve a adjuntarlo solo si necesitas reemplazarlo.</p>}
                </div>
              )}
            </FormField>
          ))}
        </div>
      )}

      {step === 4 && (
        <div className="space-y-6">
          <dl className="grid gap-x-6 gap-y-3 rounded-card bg-muted p-5 md:p-6 sm:grid-cols-2">
            {[
              ["Razón social", form.legalName],
              ["RUC", form.ruc],
              ["Tipo", form.organizationType ? ORGANIZATION_TYPES[form.organizationType] : ""],
              ["Ubicación", `${form.canton}, ${form.province}`],
              ["Representante", `${form.repName} (${form.repPosition})`],
              ["Documentos", `${Object.values(form.docs).filter(Boolean).length} de 3 cargados`],
            ].map(([term, detail]) => (
              <div key={term}>
                <dt className="text-sm text-muted-foreground">{term}</dt>
                <dd className="font-medium break-words">{detail}</dd>
              </div>
            ))}
          </dl>
          <p className="text-muted-foreground">Al enviar, la Unidad de Empleabilidad verifica tu empresa en máximo {settings.companyReviewHours} horas laborables. Hasta que sea aprobada no podrás publicar vacantes.</p>
          <div className="space-y-2">
            <div className="flex items-start gap-3">
              <Checkbox
                id="empresa-autorizacion"
                checked={form.hasAcceptedAuthorization}
                onCheckedChange={(isChecked) => { update("hasAcceptedAuthorization", isChecked === true); touch("hasAcceptedAuthorization"); }}
                aria-invalid={Boolean(shown("hasAcceptedAuthorization"))}
                aria-describedby={shown("hasAcceptedAuthorization") ? "empresa-autorizacion-error" : undefined}
                className="mt-0.5"
              />
              <label htmlFor="empresa-autorizacion" className="text-base leading-snug">
                Autorizo el tratamiento de los datos de la empresa y de su representante para verificar el registro, según la{" "}
                <Link href="/privacidad" target="_blank" className="font-medium text-primary underline underline-offset-4">política de privacidad</Link>{" "}
                <span className="text-muted-foreground">(versión {settings.privacyVersion}; se abre en otra pestaña)</span>
              </label>
            </div>
            {shown("hasAcceptedAuthorization") && <p id="empresa-autorizacion-error" role="alert" className="text-sm text-destructive">{shown("hasAcceptedAuthorization")}</p>}
          </div>
        </div>
      )}

      {serverError && <p role="alert" className="rounded-control bg-destructive/10 p-3 text-destructive">{serverError}</p>}

      <div className="flex flex-wrap items-center gap-3">
        {step > 0 && <Button type="button" variant="outline" size="lg" onClick={() => setStep(step - 1)}>Atrás</Button>}
        {step < LAST_STEP ? (
          <Button type="button" size="lg" onClick={goNext}>Siguiente</Button>
        ) : (
          <Button type="submit" size="lg">Enviar para verificación</Button>
        )}
        <Button type="button" variant="ghost" size="lg" onClick={saveDraft}>Guardar y seguir después</Button>
        <span role="status" className="text-sm text-muted-foreground">{savedAt ? `Borrador guardado a las ${savedAt}` : ""}</span>
      </div>
    </form>
  );
}
