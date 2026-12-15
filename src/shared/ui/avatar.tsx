import { cn } from "@/lib/utils";
import { initials } from "./initials";

// Persona sin foto: círculo con iniciales. Las empresas usan CompanyLogo, que es cuadrado, para no confundirlas.
export function Avatar({ name, className }: { readonly name: string; readonly className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-12 shrink-0 items-center justify-center rounded-full bg-brand-muted font-semibold text-brand-ink",
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}
