"use client";

import { CircleAlert, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  dismissDemoDataReset,
  resetDatabase,
  retryDatabaseRead,
  useDemoDataReset,
  useStorageReadIssue,
} from "@/shared/storage/store";

const NOTICE =
  "mx-auto my-4 flex w-full max-w-5xl flex-col gap-3 rounded-card border p-4 md:flex-row md:items-center md:justify-between md:px-6";

// El botón «Entendido» desaparece con el aviso: el foco pasa al contenido principal en vez de perderse.
function dismissResetNotice() {
  dismissDemoDataReset();
  document.getElementById("contenido")?.focus();
}

// Hace visible cuando una pantalla trabaja con la semilla porque los datos guardados no se pudieron leer
// o porque una versión nueva de los datos de demostración reemplazó a la anterior.
export function StorageStatusNotice() {
  const issue = useStorageReadIssue();
  const wasReset = useDemoDataReset();

  if (issue) {
    const message =
      issue === "invalid"
        ? "No pudimos leer los datos guardados. Puedes reintentar o restaurar los datos ficticios de demostración."
        : "El navegador no permitió leer o guardar los datos. Puedes reintentar o continuar temporalmente con datos ficticios.";

    return (
      <aside role="alert" className={`${NOTICE} border-destructive/30 bg-destructive/5 text-destructive`}>
        <p className="flex items-start gap-2">
          <CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
          <span>{message}</span>
        </p>
        <div className="flex flex-wrap gap-2 md:shrink-0">
          <Button variant="outline" onClick={retryDatabaseRead}>
            Reintentar lectura
          </Button>
          <Button variant="destructive" onClick={resetDatabase}>
            Usar datos ficticios
          </Button>
        </div>
      </aside>
    );
  }

  // La región de estado existe desde el primer render para que el lector de pantalla anuncie el aviso al aparecer.
  return (
    <div role="status">
      {wasReset && (
        <div className={`${NOTICE} border-info/30 bg-info/5`}>
          <p className="flex items-start gap-2">
            <Info aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-info" />
            <span>
              Actualizamos los datos ficticios de demostración. Los cambios que habías hecho en este navegador se reiniciaron.
            </span>
          </p>
          <Button variant="outline" className="md:shrink-0" onClick={dismissResetNotice}>
            Entendido
          </Button>
        </div>
      )}
    </div>
  );
}
