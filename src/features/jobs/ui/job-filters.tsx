import type { ChangeEvent } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { JobKind, WorkMode } from "@/shared/domain/types";
import { MANABI_CANTONS } from "@/shared/domain/catalogs";
import { formatMoney } from "@/shared/format";
import { NativeSelect } from "@/shared/ui/native-select";
import { countActiveFilters, SALARY_FLOORS, type JobFilters } from "../filters";
import { KIND_LABEL, MODE_LABEL } from "../labels";

const ANY = "";

interface FilterSelectProps {
  readonly id: string;
  readonly label: string;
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
  value,
  onChange,
  options,
}: FilterSelectProps) {
  return (
    <div className="min-w-0 space-y-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <NativeSelect
        id={id}
        value={value}
        onChange={(event: ChangeEvent<HTMLSelectElement>) =>
          onChange(event.target.value)
        }
      >
        <option value={ANY}>Cualquiera</option>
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
    <fieldset className="space-y-3">
      <legend className="sr-only">Filtrar vacantes</legend>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <FilterSelect
          id="filtro-modalidad"
          label="Modalidad"
          value={filters.mode ?? ANY}
          onChange={(value) =>
            onChange({ ...filters, mode: (value || null) as WorkMode | null })
          }
          options={entries(MODE_LABEL)}
        />
        <FilterSelect
          id="filtro-tipo"
          label="Tipo"
          value={filters.kind ?? ANY}
          onChange={(value) =>
            onChange({ ...filters, kind: (value || null) as JobKind | null })
          }
          options={entries(KIND_LABEL)}
        />
        <FilterSelect
          id="filtro-canton"
          label="Cantón"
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
