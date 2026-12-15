import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

// Select nativo: en el celular abre el selector del sistema, que ya es accesible y familiar.
export function NativeSelect({
  className,
  ...props
}: ComponentProps<"select">) {
  return (
    <select
      className={cn(
        "h-12 w-full appearance-none rounded-control border border-input bg-card bg-[url(/chevron.svg)] bg-[length:1rem] bg-[position:right_0.875rem_center] bg-no-repeat pr-10 pl-3.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:bg-card dark:bg-[url(/chevron-oscuro.svg)]",
        className,
      )}
      {...props}
    />
  );
}
