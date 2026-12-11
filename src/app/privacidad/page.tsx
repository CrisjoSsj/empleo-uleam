import type { Metadata } from "next";
import { DEFAULT_SETTINGS } from "@/shared/storage/database";
import { LegalPage } from "@/shared/ui/legal-page";

export const metadata: Metadata = { title: "Política de privacidad" };

// Política simulada alineada con la Ley Orgánica de Protección de Datos Personales (LOPDP, Ecuador, 2021).
export default function PrivacyPage() {
  return (
    <LegalPage
      title="Política de privacidad"
      version={DEFAULT_SETTINGS.privacyVersion}
      intro="Explicamos qué datos pedimos, para qué los usamos y cómo ejerces tus derechos según la Ley Orgánica de Protección de Datos Personales (LOPDP)."
      sections={[
        {
          title: "Responsable del tratamiento",
          body: (
            <p>
              Universidad Laica Eloy Alfaro de Manabí, Unidad de Empleabilidad (simulado). Contacto del delegado de
              protección de datos: privacidad@empleo-uleam.example.ec (dirección ficticia).
            </p>
          ),
        },
        {
          title: "Qué datos tratamos y para qué",
          body: (
            <ul>
              <li>Datos de cuenta (nombres, correo, contraseña cifrada) para darte acceso.</li>
              <li>Perfil y hoja de vida para que postules a vacantes; solo los ven las empresas si lo autorizas.</li>
              <li>Datos de empresas (RUC, representante, documentos) para verificarlas en máximo 48 horas laborables.</li>
              <li>Registros de actividad (quién hizo qué y cuándo) para trazabilidad y seguridad.</li>
            </ul>
          ),
        },
        {
          title: "Datos sensibles y decisiones automatizadas",
          body: (
            <p>
              Género, discapacidad u otros datos sensibles son opcionales, no se usan como criterio de selección y no se
              muestran a empresas sin tu autorización expresa. Ninguna contratación ni descarte se decide solo por un
              sistema automatizado; puedes pedir revisión humana de cualquier recomendación.
            </p>
          ),
        },
        {
          title: "Tus derechos",
          body: (
            <ul>
              <li>Acceso, rectificación y actualización de tus datos.</li>
              <li>Eliminación, oposición y suspensión del tratamiento.</li>
              <li>Portabilidad de tus datos en un formato legible.</li>
              <li>Retirar en cualquier momento los consentimientos opcionales, sin perder los servicios básicos.</li>
            </ul>
          ),
        },
        {
          title: "Conservación y seguridad",
          body: (
            <p>
              Guardamos los datos mientras tu cuenta esté activa y hasta cinco años después para indicadores
              institucionales anonimizados. En este prototipo todo se guarda solo en tu navegador y con datos ficticios.
            </p>
          ),
        },
      ]}
    />
  );
}
