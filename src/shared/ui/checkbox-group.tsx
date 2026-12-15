"use client";

import type { ReactNode } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { FieldErrorText } from "./form-field";

interface CheckboxGroupProps {
  readonly id: string;
  readonly legend: string;
  readonly hint?: string;
  readonly isRequired?: boolean;
  readonly options: readonly string[];
  readonly values: readonly string[];
  readonly onChange: (values: readonly string[]) => void;
  readonly error?: string | null;
  readonly columns?: 1 | 2;
  // Control extra debajo de cada opción marcada; por ejemplo, el nivel de una competencia.
  readonly renderDetail?: (option: string) => ReactNode;
}

// Selección múltiple de un catálogo (Anexo A: listas controladas). El error se enlaza a cada casilla para que el foco lo anuncie.
export function CheckboxGroup({
  id,
  legend,
  hint,
  isRequired = true,
  options,
  values,
  onChange,
  error,
  columns = 2,
  renderDetail,
}: CheckboxGroupProps) {
  const hintId = hint ? `${id}-ayuda` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(" ") || undefined;

  return (
    <fieldset className="space-y-2">
      <legend className="text-base font-semibold">
        {legend}
        {!isRequired && <span className="font-normal text-muted-foreground"> (opcional)</span>}
      </legend>
      {hint && (
        <p id={hintId} className="text-sm text-muted-foreground">
          {hint}
        </p>
      )}
      <ul className={columns === 2 ? "grid gap-2 sm:grid-cols-2" : "grid gap-2"}>
        {options.map((option) => {
          const isChecked = values.includes(option);
          return (
            <li key={option} className="rounded-control border border-input/60 bg-card transition-colors has-data-checked:border-primary has-data-checked:bg-accent">
              <label className="flex items-center gap-3 p-3.5">
                <Checkbox
                  checked={isChecked}
                  onCheckedChange={(next) =>
                    onChange(next ? [...values, option] : values.filter((item) => item !== option))
                  }
                  aria-invalid={Boolean(error)}
                  aria-describedby={describedBy}
                />
                <span>{option}</span>
              </label>
              {isChecked && renderDetail && <div className="px-3.5 pb-3.5">{renderDetail(option)}</div>}
            </li>
          );
        })}
      </ul>
      {error && errorId && (
        <FieldErrorText id={errorId} role="alert">
          {error}
        </FieldErrorText>
      )}
    </fieldset>
  );
}
