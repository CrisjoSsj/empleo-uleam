import type { Metadata } from "next";
import { DEFAULT_SETTINGS } from "@/shared/storage/database";
import { LegalPage } from "@/shared/ui/legal-page";

export const metadata: Metadata = { title: "Términos de uso" };

export default function TermsPage() {
  return (
    <LegalPage
      title="Términos de uso"
      version={DEFAULT_SETTINGS.termsVersion}
      intro="Estas reglas aplican a candidatos, empresas y personal de la ULEAM que usan la plataforma."
      sections={[
        {
          title: "Servicios gratuitos",
          body: (
            <p>
              Los servicios básicos (perfil, hoja de vida, búsqueda y postulación) son gratuitos para estudiantes y
              graduados de la ULEAM.
            </p>
          ),
        },
        {
          title: "Empresas verificadas",
          body: (
            <p>
              Una empresa publica vacantes solo después de que la Unidad de Empleabilidad aprueba su registro (RUC,
              representante legal y documentos), en un plazo máximo de 48 horas laborables.
            </p>
          ),
        },
        {
          title: "Ofertas dignas y no discriminación",
          body: (
            <ul>
              <li>La remuneración en relación de dependencia no puede ser menor al Salario Básico Unificado vigente.</li>
              <li>Se prohíben requisitos discriminatorios por género, etnia, discapacidad, edad, estado civil o religión.</li>
              <li>Las vacantes pasan por curaduría antes de publicarse.</li>
            </ul>
          ),
        },
        {
          title: "Uso responsable",
          body: (
            <p>
              Cada persona responde por la veracidad de sus datos. Podemos suspender cuentas que publiquen información
              falsa o engañosa, siempre con el motivo registrado.
            </p>
          ),
        },
      ]}
    />
  );
}
