import { cn } from "@/lib/utils";

const STOP_WORDS = new Set(["del", "de", "la", "el", "y", "s.a.", "cía.", "ltda."]);

function initials(name: string): string {
  const words = name.split(/\s+/).filter((word) => !STOP_WORDS.has(word.toLowerCase()));
  return words
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");
}

// Logo de la empresa (A.3.1, opcional). Sin logo, muestra sus iniciales en el mismo tamaño final.
export function CompanyLogo({
  name,
  logoUrl,
  size = "md",
}: {
  readonly name: string;
  readonly logoUrl: string | null;
  readonly size?: "md" | "lg";
}) {
  const box = size === "lg" ? "size-16 text-xl" : "size-14 text-lg";
  if (logoUrl) {
    // eslint-disable-next-line @next/next/no-img-element -- logos subidos por la empresa, tamaño fijo y pequeño
    return <img src={logoUrl} alt={`Logo de ${name}`} className={cn(box, "shrink-0 rounded-tile border bg-card object-cover")} />;
  }
  return (
    <span
      aria-hidden="true"
      className={cn(box, "flex shrink-0 items-center justify-center rounded-tile bg-brand-muted font-bold text-brand-ink")}
    >
      {initials(name)}
    </span>
  );
}
