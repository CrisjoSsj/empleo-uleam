"use client";

import { Download } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { User } from "@/shared/domain/types";
import { useDatabase } from "@/shared/storage/store";
import { Section } from "@/shared/ui/page-shell";
import { candidateMessage, createResumePdf } from "../actions";
import { missingApplicationSections } from "../domain";
import { resumeFileName } from "../resume";
import { formatSectionList } from "./profile-progress";

// Tiempo para que el navegador empiece la descarga antes de liberar el enlace temporal.
const REVOKE_DELAY_MS = 1000;

// Descarga un archivo generado en el navegador: enlace temporal con «download» y liberación del objeto después.
function saveFile(bytes: Uint8Array<ArrayBuffer>, fileName: string): void {
  const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), REVOKE_DELAY_MS);
}

// Hoja de vida estandarizada en PDF, generada con los datos guardados del perfil (las mismas cuatro secciones que para postular).
export function ResumeSection({ user }: { readonly user: User }) {
  const db = useDatabase();
  const missing = missingApplicationSections(db, user.id, new Date());

  function handleDownload() {
    const result = createResumePdf(user.id);
    if (!result.ok) {
      toast.error(candidateMessage(result.error));
      return;
    }
    const fileName = resumeFileName(user);
    saveFile(result.value, fileName);
    toast.success(`Se descargó tu hoja de vida: ${fileName}.`);
  }

  return (
    <Section title="Hoja de vida" index={1}>
      <div className="space-y-4 rounded-card border bg-card p-5">
        {missing.length > 0 ? (
          <p>
            Para descargar tu hoja de vida completa tu perfil en los pasos de arriba. Te falta: {formatSectionList(missing)}.
          </p>
        ) : (
          <>
            <p>
              Descarga tu hoja de vida en PDF con el formato estándar de Empleo ULEAM. Se arma con los datos guardados de tu
              perfil y el estado de tus certificados, y no incluye tu cédula ni tu fecha de nacimiento.
            </p>
            <Button type="button" size="lg" onClick={handleDownload}>
              <Download aria-hidden="true" />
              Descargar hoja de vida
            </Button>
          </>
        )}
      </div>
    </Section>
  );
}
