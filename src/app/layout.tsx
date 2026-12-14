import type { Metadata, Viewport } from "next";
import { Suspense, ViewTransition, type ReactNode } from "react";
import Link from "next/link";
import { Toaster } from "@/components/ui/sonner";
import { AppHeader, AppHeaderFallback } from "@/shared/ui/app-header";
import { StorageStatusNotice } from "@/shared/ui/storage-status-notice";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    template: "%s · Empleo ULEAM",
    default: "Empleo ULEAM: bolsa de empleo y centro de negocios",
  },
  description:
    "Prototipo académico de la Plataforma Integral de Empleo y Centro de Negocios ULEAM. Usa solo datos ficticios.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#8f1d1f" },
    { media: "(prefers-color-scheme: dark)", color: "#5c1b1b" },
  ],
};

export default function RootLayout({
  children,
}: {
  readonly children: ReactNode;
}) {
  return (
    <html lang="es-EC" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <a
          href="#contenido"
          className="sr-only z-50 rounded-lg bg-card px-4 py-3 text-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
        >
          Saltar al contenido
        </a>
        <Suspense fallback={<AppHeaderFallback />}>
          <AppHeader />
        </Suspense>
        <StorageStatusNotice />
        <main id="contenido" tabIndex={-1} className="flex flex-1 flex-col outline-none">
          <ViewTransition default="page">
            <div className="flex flex-1 flex-col">{children}</div>
          </ViewTransition>
        </main>
        <footer className="border-t">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 pt-6 pb-24 text-sm text-muted-foreground md:px-6 md:py-6">
            <span>
              Prototipo académico IS-701 · ULEAM · Datos 100 % ficticios
            </span>
            <Link
              href="/terminos"
              className="underline underline-offset-4 hover:text-foreground"
            >
              Términos de uso
            </Link>
            <Link
              href="/privacidad"
              className="underline underline-offset-4 hover:text-foreground"
            >
              Política de privacidad
            </Link>
          </div>
        </footer>
        {/* Los avisos aparecen bajo el encabezado (64 px) para no tapar la navegación ni la cuenta. */}
        <Toaster position="top-center" offset={{ top: 76 }} mobileOffset={{ top: 76 }} richColors closeButton />
      </body>
    </html>
  );
}
