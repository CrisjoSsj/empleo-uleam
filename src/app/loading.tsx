import { PageBody, PageHero } from "@/shared/ui/page-shell";

// Estado de navegación para cualquier ruta que todavía está preparando su contenido.
export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Cargando pantalla" className="flex flex-1 flex-col">
      <PageHero title={<span className="inline-block h-9 w-2/3 animate-pulse rounded-control bg-white/20" />} />
      <PageBody>
        <div className="h-32 animate-pulse rounded-card bg-muted" />
        <div className="h-48 animate-pulse rounded-card bg-muted" />
      </PageBody>
    </div>
  );
}
