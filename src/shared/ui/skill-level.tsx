import { cn } from "@/lib/utils";
import { SKILL_LEVEL_LABEL } from "@/shared/domain/catalogs";
import type { SkillLevel as Level } from "@/shared/domain/types";

const ORDER: readonly Level[] = ["basico", "intermedio", "avanzado"];

// Nivel de una competencia en tres barras crecientes. La barra acompaña al texto, nunca lo reemplaza.
export function SkillLevel({ level, className }: { readonly level: Level; readonly className?: string }) {
  const reached = ORDER.indexOf(level);
  return (
    <span className={cn("inline-flex items-center gap-2 whitespace-nowrap", className)}>
      <span aria-hidden="true" className="flex items-end gap-[3px]">
        {ORDER.map((step, index) => (
          <span
            key={step}
            className={cn("w-1.5 rounded-xs", ["h-2", "h-3", "h-4"][index], index <= reached ? "bg-primary" : "bg-border")}
          />
        ))}
      </span>
      {SKILL_LEVEL_LABEL[level]}
    </span>
  );
}
