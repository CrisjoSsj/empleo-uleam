import type { ChangeEvent } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { JobKind, WorkMode } from "@/shared/domain/types";
import { MANABI_CANTONS } from "@/shared/domain/catalogs";
import { formatMoney } from "@/shared/format";
import { cn } from "@/lib/utils";
import { NativeSelect } from "@/shared/ui/native-select";
import { countActiveFilters, SALARY_FLOORS, type JobFilters } from "../filters";
import { KIND_LABEL, MODE_LABEL } from "../labels";

const ANY = "";

interface FilterSelectProps {
  readonly id: string;
  readonly label: string;
  // Texto de la opción sin filtrar: en el celular también dice de qué trata la lista.
  readonly anyLabel: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly options: readonly {
    readonly value: string;
    readonly label: string;
  }[];
}

function FilterSelect({
  id,
  label,
  anyLabel,
  value,
  onChange,
  options,
}: FilterSelectProps) {
  return (
    <div className="relative shrink-0 space-y-1.5">
      <label htmlFor={id} className="sr-only text-sm font-medium lg:not-sr-only">
        {label}
      </label>
      <NativeSelect
        id={id}
        value={value}
        className={cn("w-auto lg:w-full", value !== ANY && "border-primary bg-accent font-medium dark:bg-accent")}
        onChange={(event: ChangeEvent<HTMLSelectElement>) =>
          onChange(event.target.value)
        }
      >
        <option value={ANY}>{anyLabel}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </NativeSelect>
    </div>
  );
}

function entries<K extends string>(labels: Readonly<Record<K, string>>) {
  return (Object.keys(labels) as K[]).map((value) => ({
    value,
    label: labels[value],
  }));
}

export function JobFiltersBar({
  filters,
  basicSalary,
  onChange,
}: {
  readonly filters: JobFilters;
  readonly basicSalary: number;
  readonly onChange: (filters: JobFilters) => void;
}) {
  const salaryOptions = [
    basicSalary,
    ...SALARY_FLOORS.filter((floor) => floor > basicSalary),
  ].map((floor) => ({
    value: String(floor),
    label: `Desde ${formatMoney(floor)}`,
  }));

  return (
    <fieldset className="min-w-0 space-y-3">
      <legend className="sr-only">Filtrar vacantes</legend>
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] md:mx-0 md:px-0 lg:flex-col lg:gap-4 lg:overflow-visible">
        <FilterSelect
          id="filtro-modalidad"
          label="Modalidad"
          anyLabel="Toda modalidad"
          value={filters.mode ?? ANY}
          onChange={(value) =>
            onChange({ ...filters, mode: (value || null) as WorkMode | null })
          }
          options={entries(MODE_LABEL)}
        />
        <FilterSelect
          id="filtro-tipo"
          label="Tipo"
          anyLabel="Todo tipo"
          value={filters.kind ?? ANY}
          onChange={(value) =>
            onChange({ ...filters, kind: (value || null) as JobKind | null })
          }
          options={entries(KIND_LABEL)}
        />
        <FilterSelect
          id="filtro-canton"
          label="Cantón"
          anyLabel="Todo cantón"
          value={filters.canton ?? ANY}
          onChange={(value) => onChange({ ...filters, canton: value || null })}
          options={MANABI_CANTONS.map((canton) => ({
            value: canton,
            label: canton,
          }))}
        />
        <FilterSelect
          id="filtro-salario"
          label="Salario"
          anyLabel="Todo salario"
          value={filters.minSalary === null ? ANY : String(filters.minSalary)}
          onChange={(value) =>
            onChange({ ...filters, minSalary: value ? Number(value) : null })
          }
          options={salaryOptions}
        />
      </div>
      {countActiveFilters(filters) > 0 && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() =>
            onChange({ mode: null, kind: null, canton: null, minSalary: null })
          }
        >
          <X aria-hidden="true" />
          Quitar filtros
        </Button>
      )}
    </fieldset>
  );
}
