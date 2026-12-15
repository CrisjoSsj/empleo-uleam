import { cn } from "@/lib/utils";
import { initials } from "@/shared/ui/initials";

const BOX = { sm: "size-11 text-base", md: "size-14 text-lg", lg: "size-18 text-2xl md:size-20" } as const;

// Logo de la empresa (A.3.1, opcional). Sin logo, muestra sus iniciales en el mismo tamaño final.
export function CompanyLogo({
  name,
  logoUrl,
  size = "md",
  className,
}: {
  readonly name: string;
  readonly logoUrl: string | null;
  readonly size?: keyof typeof BOX;
  readonly className?: string;
}) {
  if (logoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- logos subidos por la empresa, tamaño fijo y pequeño
      <img src={logoUrl} alt="" className={cn(BOX[size], "shrink-0 rounded-tile bg-card object-cover", className)} />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={cn(BOX[size], "flex shrink-0 items-center justify-center rounded-tile bg-brand-muted font-bold text-brand-ink", className)}
    >
      {initials(name)}
    </span>
  );
}
