"use client";

import { useCallback, useRef, useState } from "react";

// Campos visitados, para mostrar su error al salir de ellos sin perder clics.
// Si el error apareciera mientras el puntero sigue presionado (por ejemplo, al pulsar una casilla o un botón
// debajo del campo), la pantalla se movería bajo el puntero y el clic se perdería. Con `holdWhilePressed`
// en `onPointerDownCapture` del formulario, las marcas esperan a que se suelte el puntero y a su clic.
export function useTouchedFields() {
  const [touched, setTouched] = useState<ReadonlySet<string>>(new Set());
  const held = useRef<string[] | null>(null);

  const holdWhilePressed = useCallback(() => {
    if (held.current) return;
    held.current = [];
    const listeners = new AbortController();
    const release = () => {
      listeners.abort();
      // El clic se despacha en la misma tarea que pointerup; el temporizador corre después.
      setTimeout(() => {
        const keys = held.current ?? [];
        held.current = null;
        if (keys.length > 0) setTouched((current) => new Set([...current, ...keys]));
      });
    };
    document.addEventListener("pointerup", release, { signal: listeners.signal });
    document.addEventListener("pointercancel", release, { signal: listeners.signal });
  }, []);

  const touch = useCallback((key: string) => {
    if (held.current) held.current.push(key);
    else setTouched((current) => new Set(current).add(key));
  }, []);

  const resetTouched = useCallback(() => {
    held.current = null;
    setTouched(new Set());
  }, []);

  return { touched, touch, resetTouched, holdWhilePressed } as const;
}
