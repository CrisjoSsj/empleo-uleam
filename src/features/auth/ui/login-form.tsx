"use client";

import { useState, type SubmitEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CircleAlert, Mail } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { User } from "@/shared/domain/types";
import { DEMO_ACCOUNTS } from "@/shared/storage/seed";
import { focusFirstInvalid, FormField } from "@/shared/ui/form-field";
import { PasswordInput } from "@/shared/ui/password-input";
import { normalizeEmail } from "@/shared/validation/rules";
import { resendEmail, signIn, submitSecondFactor } from "../actions";
import { authMessage } from "../messages";
import { safeNextPath } from "../redirect";
import { ROLE_HOME, ROLE_LABEL } from "../session";

interface FormError {
  readonly code: string;
  readonly message: string;
}

function FormAlert({ error, children }: { readonly error: FormError; readonly children?: React.ReactNode }) {
  return (
    <div role="alert" className="space-y-3 rounded-xl bg-destructive/10 p-4 text-destructive">
      <p className="flex items-start gap-2">
        <CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
        <span>{error.message}</span>
      </p>
      {children}
    </div>
  );
}

function SecondFactorStep({ code, onDone }: { readonly code: string; readonly onDone: (user: User) => void }) {
  const [value, setValue] = useState("");
  const [error, setError] = useState<FormError | null>(null);

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = submitSecondFactor(value);
    if (!result.ok) {
      setError({ code: result.error, message: authMessage(result.error) });
      return;
    }
    onDone(result.value);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <div className="space-y-1">
        <h2 className="text-xl font-bold">Confirma que eres tú</h2>
        <p className="text-muted-foreground">
          Las cuentas de administración piden un código de 6 dígitos además de la contraseña.
        </p>
      </div>
      <div className="flex items-start gap-3 rounded-xl bg-muted p-4">
        <Mail aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
        <p>
          <span className="block text-sm text-muted-foreground">Bandeja simulada del prototipo</span>
          Tu código es <strong className="font-mono text-lg tracking-widest">{code}</strong> (vence en 10 minutos).
        </p>
      </div>
      {error && <FormAlert error={error} />}
      <FormField id="codigo-2fa" label="Código de verificación" isRequired>
        {(control) => (
          <Input
            {...control}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            pattern="\d{6}"
            className="max-w-48 font-mono text-lg tracking-widest"
            value={value}
            onChange={(event) => setValue(event.target.value.replace(/\D/g, ""))}
          />
        )}
      </FormField>
      <Button type="submit" size="lg" disabled={value.length !== 6}>
        Confirmar e ingresar
      </Button>
    </form>
  );
}

export function LoginForm() {
  const router = useRouter();
  const nextParam = useSearchParams().get("siguiente");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<FormError | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [pendingCode, setPendingCode] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function finish(user: User) {
    toast.success(`Ingresaste como ${ROLE_LABEL[user.role].toLowerCase()}.`);
    const destination =
      safeNextPath(nextParam, window.location.origin) ?? ROLE_HOME[user.role];
    if (destination === ROLE_HOME.candidato) {
      document.title = "Mi búsqueda de empleo · Empleo ULEAM";
    }
    router.push(destination);
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextEmailError = email.trim() ? null : "Escribe tu correo electrónico.";
    const nextPasswordError = password ? null : "Escribe tu contraseña.";
    setEmailError(nextEmailError);
    setPasswordError(nextPasswordError);
    if (nextEmailError || nextPasswordError) {
      setError(null);
      focusFirstInvalid(event.currentTarget);
      return;
    }
    setIsSubmitting(true);
    const result = await signIn(normalizeEmail(email), password);
    setIsSubmitting(false);
    if (!result.ok) {
      setError({ code: result.error, message: authMessage(result.error, result.until) });
      return;
    }
    if (result.value.kind === "needs_code") {
      setPendingCode(result.value.code);
      return;
    }
    finish(result.value.user);
  }

  function handleResend() {
    const result = resendEmail(normalizeEmail(email));
    if (!result.ok) {
      setError({ code: result.error, message: authMessage(result.error) });
      return;
    }
    router.push(`/verificar-correo?correo=${encodeURIComponent(normalizeEmail(email))}`);
  }

  if (pendingCode) return <SecondFactorStep code={pendingCode} onDone={finish} />;

  return (
    <div className="space-y-8">
      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        {error && (
          <FormAlert error={error}>
            {error.code === "correo_sin_verificar" && (
              <Button type="button" variant="outline" onClick={handleResend}>
                Enviarme un nuevo enlace
              </Button>
            )}
          </FormAlert>
        )}
        <FormField id="ingreso-correo" label="Correo electrónico" error={emailError} isRequired>
          {(control) => (
            <Input
              {...control}
              type="email"
              inputMode="email"
              autoComplete="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setEmailError(null);
              }}
            />
          )}
        </FormField>
        <FormField id="ingreso-clave" label="Contraseña" error={passwordError} isRequired>
          {(control) => (
            <PasswordInput
              {...control}
              autoComplete="current-password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setPasswordError(null);
              }}
            />
          )}
        </FormField>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Button type="submit" size="lg" disabled={isSubmitting}>
            {isSubmitting ? "Ingresando…" : "Ingresar"}
          </Button>
          {isSubmitting && (
            <p role="status" className="text-sm text-muted-foreground">
              Validando tus datos…
            </p>
          )}
          <p className="text-muted-foreground">
            ¿No tienes cuenta?{" "}
            <Link href="/registro" className="font-medium text-primary underline underline-offset-4">
              Créala aquí
            </Link>
          </p>
        </div>
      </form>

      <section id="cuentas-prueba" aria-labelledby="cuentas-prueba-titulo" className="space-y-3 border-t pt-6">
        <h2 id="cuentas-prueba-titulo" className="text-lg font-bold">
          Cuentas de prueba
        </h2>
        <p className="text-muted-foreground">Datos ficticios para revisar el prototipo. Elige una para llenar el formulario.</p>
        <ul className="divide-y rounded-xl border bg-card">
          {DEMO_ACCOUNTS.map((account) => (
            <li key={account.email} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <span className="min-w-0">
                <span className="block font-medium">{account.label}</span>
                <span className="block truncate text-sm text-muted-foreground">
                  {account.email} · {account.password}
                </span>
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                aria-label={`Usar esta cuenta: ${account.label}`}
                onClick={() => {
                  setEmail(account.email);
                  setPassword(account.password);
                  setError(null);
                  document.getElementById("ingreso-clave")?.focus();
                }}
              >
                Usar esta cuenta
              </Button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
