import type { Metadata, Viewport } from "next";
import { Suspense, ViewTransition, type ReactNode } from "react";
import { Schibsted_Grotesk } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { AppHeader, AppHeaderFallback } from "@/shared/ui/app-header";
import { SiteFooter } from "@/shared/ui/site-footer";
import { StorageStatusNotice } from "@/shared/ui/storage-status-notice";
import "./globals.css";

const schibsted = Schibsted_Grotesk({ subsets: ["latin"], variable: "--font-schibsted", display: "swap" });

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
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0e1110" },
  ],
};

export default function RootLayout({
  children,
}: {
  readonly children: ReactNode;
}) {
  return (
    <html lang="es-EC" className={`h-full antialiased ${schibsted.variable}`}>
      <body className="flex min-h-full flex-col">
        <a
          href="#contenido"
          className="sr-only z-50 rounded-control bg-card px-4 py-3 text-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
        >
          Saltar al contenido
        </a>
        {/* Antes del encabezado: en el inicio la foto sube por detrás de él y taparía el aviso. */}
        <StorageStatusNotice />
        <Suspense fallback={<AppHeaderFallback />}>
          <AppHeader />
        </Suspense>
        <main id="contenido" tabIndex={-1} className="flex flex-1 flex-col outline-none">
          <ViewTransition default="page">
            <div className="flex flex-1 flex-col">{children}</div>
          </ViewTransition>
        </main>
        <SiteFooter />
        {/* Los avisos aparecen bajo el encabezado (64 px) para no tapar la navegación ni la cuenta. */}
        <Toaster position="top-center" offset={{ top: 76 }} mobileOffset={{ top: 76 }} richColors closeButton />
      </body>
    </html>
  );
}
