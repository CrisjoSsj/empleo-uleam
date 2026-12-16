"use client";

import { useRef, type ReactNode } from "react";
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

interface ConfirmDialogProps {
  readonly isOpen: boolean;
  readonly onOpenChange: (isOpen: boolean) => void;
  readonly title: string;
  readonly description: ReactNode;
  readonly confirmLabel: string;
  readonly onConfirm: () => void;
  readonly isDestructive?: boolean;
  // Dónde dejar el foco al confirmar, cuando el botón que abrió el diálogo deja de existir.
  // Al cancelar, el foco vuelve a ese botón como siempre.
  readonly focusAfterConfirm?: () => HTMLElement | null;
}

// Confirmación antes de una acción final o difícil de deshacer; cancelar cuesta lo mismo que confirmar.
export function ConfirmDialog({
  isOpen,
  onOpenChange,
  title,
  description,
  confirmLabel,
  onConfirm,
  isDestructive = false,
  focusAfterConfirm,
}: ConfirmDialogProps) {
  const isConfirmedRef = useRef(false);
  // Base UI pide el destino del foco al terminar de cerrar, cuando la pantalla ya cambió.
  const finalFocus = focusAfterConfirm && {
    finalFocus: () => {
      const wasConfirmed = isConfirmedRef.current;
      isConfirmedRef.current = false;
      return (wasConfirmed && focusAfterConfirm()) || true;
    },
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={onOpenChange}>
      <AlertDialogContent {...finalFocus}>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            variant={isDestructive ? "destructive" : "default"}
            onClick={() => {
              isConfirmedRef.current = true;
              onConfirm();
            }}
          >
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
