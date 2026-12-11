"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { resetDatabase } from "@/shared/storage/store";
import { ConfirmDialog } from "./confirm-dialog";

// Devuelve el prototipo al estado inicial; útil antes de cada prueba con usuarios o de la sustentación.
export function ResetDemoData() {
  const [isOpen, setIsOpen] = useState(false);
  const router = useRouter();

  function handleReset() {
    resetDatabase();
    setIsOpen(false);
    toast.success("Datos de demostración restablecidos.");
    router.push("/");
  }

  return (
    <>
      <Button variant="outline" onClick={() => setIsOpen(true)}>
        <RotateCcw aria-hidden="true" />
        Restablecer datos de demostración
      </Button>
      <ConfirmDialog
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        title="¿Restablecer los datos de demostración?"
        description="Se borran las cuentas, empresas y postulaciones creadas en este navegador y se cierra la sesión. Vuelven las cuentas de prueba del README."
        confirmLabel="Sí, restablecer"
        onConfirm={handleReset}
        isDestructive
      />
    </>
  );
}
