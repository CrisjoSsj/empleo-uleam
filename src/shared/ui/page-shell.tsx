import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

// La franja de marca continúa el encabezado y la hoja de contenido se monta sobre ella (capas, no cajas sueltas).
export function PageHero({
  title,
  subtitle,
  children,
  size = "default",
}: {
  readonly title: ReactNode;
  readonly subtitle?: ReactNode;
  readonly children?: ReactNode;
  readonly size?: "default" | "compact";
}) {
  return (
    <section className="bg-brand text-brand-foreground">
      <div
        className={cn(
          "mx-auto max-w-5xl space-y-3 px-4 md:px-6",
          size === "compact" ? "pt-4 pb-12" : "pt-6 pb-14 md:pt-10 md:pb-20",
        )}
      >
        <h1 className={cn("rise max-w-3xl font-bold text-balance", size === "compact" ? "text-3xl" : "text-3xl md:text-4xl")}>
          {title}
        </h1>
        {subtitle && (
          <p className="rise max-w-2xl text-lg text-brand-foreground/85" style={{ "--i": 1 } as React.CSSProperties}>
            {subtitle}
          </p>
        )}
        {children && (
          <div className="rise pt-3" style={{ "--i": 2 } as React.CSSProperties}>
            {children}
          </div>
        )}
      </div>
    </section>
  );
}

export function PageBody({ children, width = "wide" }: { readonly children: ReactNode; readonly width?: "wide" | "narrow" }) {
  return (
    <div className="relative z-10 -mt-7 flex-1 rounded-t-sheet bg-background shadow-[0_-8px_24px_-12px_rgb(0_0_0/0.25)]">
      <div className={cn("mx-auto space-y-10 px-4 pt-7 pb-24 md:px-6 md:pb-14", width === "wide" ? "max-w-5xl" : "max-w-2xl")}>
        {children}
      </div>
    </div>
  );
}

export function Section({
  title,
  action,
  index = 0,
  children,
}: {
  readonly title: string;
  readonly action?: ReactNode;
  readonly index?: number;
  readonly children: ReactNode;
}) {
  const id = `seccion-${title.toLowerCase().replace(/[^a-z0-9áéíóúñ]+/g, "-")}`;
  return (
    <section aria-labelledby={id} className="rise space-y-4" style={{ "--i": index + 3 } as React.CSSProperties}>
      <div className="flex items-baseline justify-between gap-4">
        <h2 id={id} className="text-xl font-bold md:text-2xl">
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}
