"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { resetDatabase } from "@/shared/storage/store";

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
      <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Restablecer los datos de demostración?</AlertDialogTitle>
            <AlertDialogDescription>
              Se borran las cuentas, empresas y postulaciones creadas en este navegador y se cierra la sesión. Vuelven
              las cuentas de prueba del README.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={handleReset}>
              Sí, restablecer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
