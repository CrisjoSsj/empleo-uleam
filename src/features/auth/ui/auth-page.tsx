import Image from "next/image";
import type { ReactNode } from "react";
import { PHOTOS, PUERTO_MOVIL } from "@/assets/photos";

// Pantallas de cuenta: el formulario a la izquierda y, si hay ancho, el puerto de Manta a todo el alto a la derecha.
export function AuthPage({
  title,
  subtitle,
  children,
}: {
  readonly title: string;
  readonly subtitle: string;
  readonly children: ReactNode;
}) {
  return (
    <div className="flex-1 lg:grid lg:grid-cols-[1fr_42%]">
      <div className="mx-auto w-full max-w-xl space-y-8 px-4 pt-8 pb-16 md:px-6 lg:pt-14 lg:pb-24">
        <section className="space-y-2">
          <h1 className="text-3xl font-bold md:text-[2.5rem] md:leading-tight">{title}</h1>
          <p className="text-lg text-muted-foreground">{subtitle}</p>
        </section>
        {children}
      </div>
      <div className="hidden lg:block">
        <div className="sticky top-16 h-[calc(100dvh-4rem)]">
          <Image src={PUERTO_MOVIL} alt={PHOTOS.puerto.alt} fill sizes="42vw" className="object-cover dark:brightness-75" />
        </div>
      </div>
    </div>
  );
}
