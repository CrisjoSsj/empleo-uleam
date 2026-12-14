"use client";

import { CircleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  resetDatabase,
  retryDatabaseRead,
  useStorageReadIssue,
} from "@/shared/storage/store";

// Hace visible cuando una pantalla trabaja con la semilla porque los datos guardados no se pudieron leer.
export function StorageStatusNotice() {
  const issue = useStorageReadIssue();
  if (!issue) return null;

  const message =
    issue === "invalid"
      ? "No pudimos leer los datos guardados. Puedes reintentar o restaurar los datos ficticios de demostración."
      : "El navegador no permitió leer o guardar los datos. Puedes reintentar o continuar temporalmente con datos ficticios.";

  return (
    <aside
      role="alert"
      className="mx-auto my-4 flex w-full max-w-5xl flex-col gap-3 rounded-card border border-destructive/30 bg-destructive/5 p-4 text-destructive md:flex-row md:items-center md:justify-between md:px-6"
    >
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
