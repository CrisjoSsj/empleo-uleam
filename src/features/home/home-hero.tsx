import { getImageProps } from "next/image";
import Link from "next/link";
import { PHOTOS, PUERTO_MOVIL } from "@/assets/photos";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SearchField } from "@/shared/ui/search-field";

const WIDE_SCREEN = "(min-width: 768px)";
// La foto cubre todo el alto: en pantallas angostas se dibuja más ancha que la ventana y hay que pedirla a ese tamaño.
const WIDE_SIZES = "(min-width: 1460px) 100vw, 1460px";

// Portada: el título ocupa el cielo y la búsqueda flota sobre el mar. La foto sube por detrás del encabezado (-mt-16).
export function HomeHero({ query, onQueryChange }: { readonly query: string; readonly onQueryChange: (query: string) => void }) {
  const { alt } = PHOTOS.puerto;
  const { props: wide } = getImageProps({ alt, src: PHOTOS.puerto.image, sizes: WIDE_SIZES });
  const { props: narrow } = getImageProps({ alt, src: PUERTO_MOVIL, sizes: "100vw", loading: "eager", fetchPriority: "high" });

  return (
    <section className="relative isolate -mt-16 flex min-h-[35rem] flex-col overflow-hidden pt-16 text-hero-ink md:min-h-[38rem]">
      <picture>
        <source media={WIDE_SCREEN} srcSet={wide.srcSet} sizes={wide.sizes} />
        <img {...narrow} alt={alt} className="absolute inset-0 -z-20 size-full object-cover md:object-[30%_64%]" />
      </picture>
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-(image:--hero-veil)" />
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-between gap-8 px-4 pt-4 pb-7 md:px-6 md:pt-10 md:pb-12">
        <div className="rise space-y-3">
          <h1 className="max-w-[24ch] text-[1.9rem] leading-[1.08] font-bold tracking-[-0.025em] md:max-w-[20ch] md:text-[3.5rem]">
            Empleo y prácticas para estudiantes y graduados de la ULEAM
          </h1>
          <p className="max-w-[44ch] font-medium text-pretty md:text-lg">
            Empresas verificadas de Manabí publican aquí. Completas tu perfil una vez y postulas con un clic.
          </p>
        </div>
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <SearchField value={query} onChange={onQueryChange} label="Buscar vacantes" placeholder="Cargo, empresa o cantón" />
          <Link
            href="/registro"
            className={cn(buttonVariants({ size: "lg" }), "bg-brand text-brand-foreground hover:bg-brand/90 dark:bg-primary dark:text-primary-foreground md:h-15 md:rounded-card")}
          >
            Crear cuenta gratis
          </Link>
        </div>
      </div>
    </section>
  );
}
