import type { ReactNode } from "react";
import { CircleAlert } from "lucide-react";
import { Label } from "@/components/ui/label";

export interface FieldControlProps {
  readonly id: string;
  readonly "aria-invalid": boolean;
  readonly "aria-describedby": string | undefined;
  readonly "aria-required": boolean;
}

interface FormFieldProps {
  readonly id: string;
  readonly label: string;
  readonly hint?: string;
  readonly error?: string | null;
  readonly isRequired?: boolean;
  // "alert" anuncia el error apenas aparece, para campos que fallan sin mover el foco (por ejemplo, al elegir un archivo).
  readonly errorRole?: "alert";
  readonly children: (control: FieldControlProps) => ReactNode;
}

// Campo accesible: etiqueta visible, ayuda y error junto al campo enlazados con aria-describedby.
export function FormField({
  id,
  label,
  hint,
  error,
  isRequired = false,
  errorRole,
  children,
}: FormFieldProps) {
  const hintId = hint ? `${id}-ayuda` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(" ") || undefined;

  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="text-base font-semibold">
        {label}
        {!isRequired && (
          <span className="font-normal text-muted-foreground">(opcional)</span>
        )}
      </Label>
      {children({
        id,
        "aria-invalid": Boolean(error),
        "aria-describedby": describedBy,
        "aria-required": isRequired,
      })}
      {error && errorId && (
        <FieldErrorText id={errorId} {...(errorRole ? { role: errorRole } : {})}>
          {error}
        </FieldErrorText>
      )}
      {hint && (
        <p id={hintId} className="text-sm text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  );
}

// Error junto al campo o al grupo: siempre con ícono y texto (el color nunca va solo).
export function FieldErrorText({
  id,
  role,
  children,
}: {
  readonly id: string;
  readonly role?: "alert";
  readonly children: ReactNode;
}) {
  return (
    <p id={id} role={role} className="flex items-start gap-1.5 text-sm text-destructive">
      <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

// Lleva el foco al primer campo con error después de enviar (WCAG 3.3.1).
export function focusFirstInvalid(form: HTMLFormElement | null): void {
  form?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
}
