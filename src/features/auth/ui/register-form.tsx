"use client";

import { useRef, useState, type SubmitEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import type { Role } from "@/shared/domain/types";
import { useDatabase } from "@/shared/storage/store";
import { FormField, focusFirstInvalid } from "@/shared/ui/form-field";
import { PasswordInput } from "@/shared/ui/password-input";
import {
  normalizeEmail,
  validateConsent,
  validateEmail,
  validatePassword,
  validatePasswordConfirmation,
  validatePersonName,
  type FieldError,
} from "@/shared/validation/rules";
import { registerUser } from "../actions";
import { authMessage } from "../messages";

type FieldName =
  "firstNames" | "lastNames" | "email" | "password" | "confirmation" | "terms";
type Errors = Partial<Record<FieldName, FieldError>>;

interface FormState {
  readonly role: Extract<Role, "candidato" | "empresa">;
  readonly firstNames: string;
  readonly lastNames: string;
  readonly email: string;
  readonly password: string;
  readonly confirmation: string;
  readonly hasAcceptedTerms: boolean;
}

const INITIAL: FormState = {
  role: "candidato",
  firstNames: "",
  lastNames: "",
  email: "",
  password: "",
  confirmation: "",
  hasAcceptedTerms: false,
};

const ROLE_OPTIONS = [
  {
    value: "candidato",
    title: "Busco empleo o prácticas",
    detail: "Estudiante de último nivel o graduado ULEAM",
  },
  {
    value: "empresa",
    title: "Busco talento",
    detail: "Empresa, institución o emprendimiento con RUC",
  },
] as const;

const PASSWORD_RULES = [
  { label: "10 caracteres o más", test: (value: string) => value.length >= 10 },
  {
    label: "Una mayúscula",
    test: (value: string) => /[A-ZÁÉÍÓÚÑ]/.test(value),
  },
  {
    label: "Una minúscula",
    test: (value: string) => /[a-záéíóúñ]/.test(value),
  },
  { label: "Un número", test: (value: string) => /\d/.test(value) },
  {
    label: "Un símbolo (* # ! @)",
    test: (value: string) => /[^A-Za-z0-9ÁÉÍÓÚÑáéíóúñ]/.test(value),
  },
] as const;

function validate(form: FormState): Errors {
  return {
    firstNames: validatePersonName(form.firstNames),
    lastNames: validatePersonName(form.lastNames),
    email: validateEmail(normalizeEmail(form.email)),
    password: validatePassword(form.password),
    confirmation: validatePasswordConfirmation(
      form.password,
      form.confirmation,
    ),
    terms: validateConsent(form.hasAcceptedTerms),
  };
}

function hasErrors(errors: Errors): boolean {
  return Object.values(errors).some(Boolean);
}

export function RegisterForm() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const { settings } = useDatabase();
  const [form, setForm] = useState<FormState>(INITIAL);
  const [touched, setTouched] = useState<ReadonlySet<FieldName>>(new Set());
  const [serverError, setServerError] = useState<FieldError>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const errors = validate(form);
  const visibleError = (field: FieldName): FieldError =>
    touched.has(field) ? (errors[field] ?? null) : null;

  function update<K extends keyof FormState>(field: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [field]: value }));
    if (field === "email") setServerError(null);
  }

  function touch(field: FieldName) {
    setTouched((current) => new Set(current).add(field));
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const honeypot = new FormData(event.currentTarget).get("sitio_web");
    setTouched(
      new Set<FieldName>([
        "firstNames",
        "lastNames",
        "email",
        "password",
        "confirmation",
        "terms",
      ]),
    );
    if (hasErrors(errors)) {
      requestAnimationFrame(() => focusFirstInvalid(formRef.current));
      return;
    }
    // Campo trampa invisible: un bot lo llena; una persona nunca lo ve (anti-robots sin pasos extra).
    if (honeypot) return;

    setIsSubmitting(true);
    const result = await registerUser({
      ...form,
      email: normalizeEmail(form.email),
    });
    setIsSubmitting(false);
    if (!result.ok) {
      setServerError(authMessage(result.error));
      requestAnimationFrame(() =>
        document.getElementById("registro-correo")?.focus(),
      );
      return;
    }
    router.push(
      `/verificar-correo?correo=${encodeURIComponent(result.value.email)}`,
    );
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      noValidate
      className="space-y-6"
    >
      <fieldset className="space-y-3">
        <legend className="mb-3 text-base font-medium">¿Qué necesitas?</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {ROLE_OPTIONS.map((option) => (
            <label
              key={option.value}
              className="flex cursor-pointer gap-3 rounded-card border-2 bg-card p-4 transition-colors has-checked:border-primary has-checked:bg-accent has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
            >
              <input
                type="radio"
                name="rol"
                value={option.value}
                checked={form.role === option.value}
                onChange={() => update("role", option.value)}
                className="mt-1 size-5 accent-[var(--primary)]"
              />
              <span>
                <span className="block font-semibold">{option.title}</span>
                <span className="block text-sm text-muted-foreground">
                  {option.detail}
                </span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-6 sm:grid-cols-2">
        <FormField
          id="registro-nombres"
          label="Nombres"
          error={visibleError("firstNames")}
          isRequired
        >
          {(control) => (
            <Input
              {...control}
              autoComplete="given-name"
              value={form.firstNames}
              onChange={(event) => update("firstNames", event.target.value)}
              onBlur={() => touch("firstNames")}
            />
          )}
        </FormField>
        <FormField
          id="registro-apellidos"
          label="Apellidos"
          error={visibleError("lastNames")}
          isRequired
        >
          {(control) => (
            <Input
              {...control}
              autoComplete="family-name"
              value={form.lastNames}
              onChange={(event) => update("lastNames", event.target.value)}
              onBlur={() => touch("lastNames")}
            />
          )}
        </FormField>
      </div>

      <FormField
        id="registro-correo"
        label="Correo electrónico"
        hint={
          form.role === "empresa"
            ? "Usa el correo de tu cargo; lo verificaremos."
            : "Puedes usar tu correo institucional o personal."
        }
        error={serverError ?? visibleError("email")}
        isRequired
      >
        {(control) => (
          <Input
            {...control}
            type="email"
            inputMode="email"
            autoComplete="email"
            maxLength={120}
            value={form.email}
            onChange={(event) => update("email", event.target.value)}
            onBlur={() => {
              update("email", normalizeEmail(form.email));
              touch("email");
            }}
          />
        )}
      </FormField>
      {serverError && (
        <p className="-mt-4 text-sm">
          <Link
            href="/ingresar"
            className="font-medium text-primary underline underline-offset-4"
          >
            Ir a ingresar con ese correo
          </Link>
        </p>
      )}

      <FormField
        id="registro-clave"
        label="Contraseña"
        error={visibleError("password")}
        isRequired
      >
        {(control) => (
          <>
            <PasswordInput
              {...control}
              aria-describedby={[
                control["aria-describedby"],
                "registro-clave-reglas",
              ]
                .filter(Boolean)
                .join(" ")}
              autoComplete="new-password"
              value={form.password}
              onChange={(event) => update("password", event.target.value)}
              onBlur={() => touch("password")}
            />
            <ul
              id="registro-clave-reglas"
              className="grid gap-1 pt-1 text-sm sm:grid-cols-2"
              aria-label="Requisitos de la contraseña"
            >
              {PASSWORD_RULES.map((rule) => {
                const isMet = rule.test(form.password);
                return (
                  <li
                    key={rule.label}
                    className={
                      isMet
                        ? "flex items-center gap-1.5 text-success"
                        : "flex items-center gap-1.5 text-muted-foreground"
                    }
                  >
                    {isMet ? (
                      <Check aria-hidden="true" className="size-4" />
                    ) : (
                      <X aria-hidden="true" className="size-4" />
                    )}
                    {rule.label}
                    <span className="sr-only">
                      {isMet ? "(cumplido)" : "(pendiente)"}
                    </span>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </FormField>

      <FormField
        id="registro-confirmacion"
        label="Repite la contraseña"
        error={visibleError("confirmation")}
        isRequired
      >
        {(control) => (
          <PasswordInput
            {...control}
            autoComplete="new-password"
            value={form.confirmation}
            onChange={(event) => update("confirmation", event.target.value)}
            onBlur={() => touch("confirmation")}
          />
        )}
      </FormField>

      <div className="space-y-2">
        <div className="flex items-start gap-3">
          <Checkbox
            id="registro-terminos"
            checked={form.hasAcceptedTerms}
            onCheckedChange={(isChecked) => {
              update("hasAcceptedTerms", isChecked === true);
              touch("terms");
            }}
            aria-invalid={Boolean(visibleError("terms"))}
            aria-describedby={
              visibleError("terms") ? "registro-terminos-error" : undefined
            }
            className="mt-0.5"
          />
          <label htmlFor="registro-terminos" className="text-base leading-snug">
            Acepto los{" "}
            <Link
              href="/terminos"
              target="_blank"
              className="font-medium text-primary underline underline-offset-4"
            >
              términos de uso
            </Link>{" "}
            y la{" "}
            <Link
              href="/privacidad"
              target="_blank"
              className="font-medium text-primary underline underline-offset-4"
            >
              política de privacidad
            </Link>{" "}
            <span className="text-muted-foreground">
              (versión {settings.termsVersion}; se abren en otra pestaña)
            </span>
          </label>
        </div>
        {visibleError("terms") && (
          <p id="registro-terminos-error" className="text-sm text-destructive">
            {visibleError("terms")}
          </p>
        )}
      </div>

      <div
        aria-hidden="true"
        className="absolute -left-[9999px] h-px w-px overflow-hidden"
      >
        <label htmlFor="sitio_web">No completar este campo</label>
        <input
          id="sitio_web"
          name="sitio_web"
          type="text"
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      <Button
        type="submit"
        size="lg"
        className="w-full"
        disabled={isSubmitting}
      >
        {isSubmitting ? "Creando cuenta…" : "Crear cuenta"}
      </Button>
    </form>
  );
}
