"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { PageBody, PageHero } from "@/shared/ui/page-shell";

// Recuperación común cuando una vista no puede renderizarse por un fallo inesperado.
export default function ErrorPage({
  error,
  reset,
}: {
  readonly error: Error & { digest?: string };
  readonly reset: () => void;
}) {
  useEffect(() => {
    console.error("[ruta] No se pudo mostrar esta pantalla.", error);
  }, [error]);

  return (
    <>
      <PageHero width="narrow" title="No pudimos cargar esta pantalla" />
      <PageBody width="narrow">
        <div role="alert" className="space-y-4 rounded-card border border-destructive/30 bg-destructive/5 p-5">
          <p>Ocurrió un problema al mostrar el contenido. Intenta cargarlo de nuevo.</p>
          <Button size="lg" onClick={reset}>Reintentar</Button>
        </div>
      </PageBody>
    </>
  );
}
