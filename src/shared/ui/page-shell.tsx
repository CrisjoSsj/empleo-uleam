import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Width = "wide" | "narrow";

// El encabezado y el cuerpo comparten el mismo eje: cada página pasa el mismo ancho a los dos.
const CONTAINER: Readonly<Record<Width, string>> = {
  wide: "mx-auto w-full max-w-6xl px-4 md:px-6",
  narrow: "mx-auto w-full max-w-2xl px-4 md:px-6",
};

// Encabezado de página: título a la izquierda y, si hay, la acción principal a la derecha.
export function PageHero({
  title,
  subtitle,
  leading,
  action,
  children,
  width = "wide",
}: {
  readonly title: ReactNode;
  readonly subtitle?: ReactNode;
  readonly leading?: ReactNode;
  readonly action?: ReactNode;
  readonly children?: ReactNode;
  readonly width?: Width;
}) {
  return (
    <section>
      <div className={cn(CONTAINER[width], "space-y-5 pt-8 md:pt-12")}>
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-5">
          <div className="flex min-w-0 items-center gap-4 md:gap-5">
            {leading}
            <div className="min-w-0 space-y-1.5">
              <h1 className="max-w-3xl text-3xl leading-[1.12] font-bold wrap-anywhere md:text-[2.5rem]">{title}</h1>
              {subtitle && <div className="max-w-2xl text-lg text-muted-foreground">{subtitle}</div>}
            </div>
          </div>
          {action}
        </div>
        {children}
      </div>
    </section>
  );
}

export function PageBody({ children, width = "wide" }: { readonly children: ReactNode; readonly width?: Width }) {
  return <div className={cn(CONTAINER[width], "flex-1 space-y-12 pt-8 pb-16 md:pt-10 md:pb-24")}>{children}</div>;
}

export function Section({
  title,
  action,
  children,
}: {
  readonly title: string;
  readonly action?: ReactNode;
  readonly children: ReactNode;
}) {
  const id = `seccion-${title.toLowerCase().replace(/[^a-z0-9áéíóúñ]+/g, "-")}`;
  return (
    <section aria-labelledby={id} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2 id={id} className="text-xl font-bold md:text-2xl">
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}
