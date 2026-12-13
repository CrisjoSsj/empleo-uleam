# Empleo ULEAM: prototipo de la Plataforma Integral de Empleo y Centro de Negocios

Prototipo funcional web del proyecto final de **IS-701 Diseño Centrado en el Usuario** (ULEAM, 7.º nivel, paralelo A, período 2026-2). Implementa la **Etapa 1 – Núcleo de empleo** del _Modelo de Gestión de la Plataforma Integral de Empleo y Centro de Negocios ULEAM_ (noviembre de 2026) para tres roles: candidato (estudiante o graduado), empresa y administración.

- **Prototipo desplegado:** https://empleo-uleam-crisjos-projects.vercel.app
- **Repositorio:** https://github.com/CrisjoSsj/empleo-uleam
- **Datos:** 100 % ficticios. No se cargan datos personales reales.

## Integrantes

| Integrante      | Responsabilidad principal                         |
| --------------- | ------------------------------------------------- |
| _Por completar_ | Base técnica, F1 Registro y acceso, despliegue    |
| _Por completar_ | F2 Registro de empresa y verificación             |
| _Por completar_ | F2 Revisión de empresas (administración)          |
| _Por completar_ | F3 Perfil del candidato y hoja de vida PDF        |
| _Por completar_ | F4 Publicación y curaduría de vacantes            |
| _Por completar_ | F4 Búsqueda, postulación y ATS                    |
| _Por completar_ | Funcionalidad adicional y tablero de indicadores  |
| _Por completar_ | Investigación, evaluación y documentos de `/docs` |

## Cuentas de prueba

También aparecen en la pantalla **Ingresar** con un botón para llenar el formulario.

| Rol                                 | Correo              | Contraseña       |
| ----------------------------------- | ------------------- | ---------------- |
| Candidata graduada                  | `candidato@demo.ec` | `Candidato*2026` |
| Empresa aprobada                    | `empresa@demo.ec`   | `Empresa*2026`   |
| Empresa pendiente de verificación   | `pendiente@demo.ec` | `Empresa*2026`   |
| Administración (gestora de carrera) | `admin@demo.ec`     | `Admin*2026!`    |

La cuenta de administración pide un código de 6 dígitos (doble factor del Anexo A.2). En el prototipo el código aparece en una "bandeja simulada" en la misma pantalla. El botón **Restablecer datos de demostración** del inicio devuelve todo al estado inicial.

## Tecnologías

- Next.js 16 (App Router), React 19.3 y TypeScript en modo estricto.
- Tailwind CSS 4 y shadcn/ui sobre Base UI (componentes accesibles).
- Persistencia simulada en `localStorage` con datos semilla en JSON. No hay backend ni claves.
- Contraseñas con PBKDF2-SHA512 y sal (Web Crypto).
- Pruebas: Vitest (reglas de negocio) y Playwright + axe-core (flujos E2E, WCAG 2.2 AA, 360 px).
- Despliegue: Vercel conectado al repositorio (HTTPS).

## Trazabilidad con el Modelo de Gestión

| Flujo                                      | Módulo (cap. 10)                                                     | Fase del SOP (cap. 8)                    | Anexo A            | Rutas                                                                               | Estado                                                           |
| ------------------------------------------ | -------------------------------------------------------------------- | ---------------------------------------- | ------------------ | ----------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| F1 Registro y acceso                       | Usuarios, roles y permisos                                           | Fase 7 (registro de perfiles)            | A.1, A.2           | `/registro`, `/verificar-correo`, `/ingresar`, `/salir`, `/terminos`, `/privacidad` | Hecho                                                            |
| F2 Registro de empresa y verificación      | Empresas e instituciones                                             | Fase 4 (verificación en 48 h laborables) | A.3, A.17, A.18    | `/empresa`, `/empresa/registro`, `/admin`                                           | Hecho: formulario por pasos, estados, plazo y decisión del admin |
| F3 Perfil del candidato y hoja de vida     | Perfiles de candidatos                                               | Fase 7                                   | A.4                | `/candidato`                                                                        | En curso                                                         |
| F4 Vacantes, postulación y seguimiento     | Vacantes y pasantías; Postulaciones y ATS; Administración y reportes | Fases 5, 6, 8, 9 y 10                    | A.5, A.6, A.7, A.8 | `/`, `/vacantes/[id]`, `/candidato`, `/empresa`, `/empresa/vacantes/[id]`, `/empresa/postulaciones/[id]`, `/admin` | Búsqueda, postulación y ATS hechos; publicación y curaduría en curso |
| Adicional: emparejamiento por competencias | Analítica avanzada e IA (Etapa 4)                                    | Fase 9                                   | 10.2, 10.5         | `/candidato/emparejamiento`, `/vacantes/[id]`, `/empresa/postulaciones/[id]` | Hecho: comparación explicada con reglas fijas, consentimiento `uso_ia` y decisión humana |

Reglas del Modelo implementadas en la base:

- La empresa no publica vacantes hasta estar **Aprobada** (`canCompanyPublishJobs`, `src/shared/domain/workflows.ts`).
- Servicios básicos **gratuitos** para estudiantes y graduados (textos de registro, inicio y términos).
- Estados de empresa (A.18) y de postulación (A.7) como máquinas de estado con pruebas.
- Consentimientos **no premarcados**, guardados con versión del texto, fecha, hora e IP simulada (A.1).
- Bitácora de acciones relevantes con usuario, fecha y hora (10.2).

### Reglas de validación del Anexo A.1

Implementadas en `src/shared/validation/rules.ts`, con mensajes en español junto al campo:

| Regla                                                      | Función                                | Usada en   |
| ---------------------------------------------------------- | -------------------------------------- | ---------- |
| Cédula: 10 dígitos, provincia, tercer dígito y módulo 10   | `validateCedula`                       | F3         |
| RUC: 13 dígitos y estructura por tipo                      | `validateRuc`                          | F2         |
| Correo: formato, minúsculas, máximo 120                    | `validateEmail`, `normalizeEmail`      | F1         |
| Celular: 10 dígitos desde 09 o +593                        | `validateMobile`                       | F2, F3     |
| Contraseña: 10+ con mayúscula, minúscula, número y símbolo | `validatePassword`                     | F1         |
| Fechas: dd/mm/aaaa y coherencia inicio–fin                 | `validateDate`, `validateDateRange`    | F3, F4     |
| Montos: positivos, 2 decimales, mínimo SBU                 | `validateAmount`                       | F4         |
| Archivos: PDF ≤ 5 MB; JPG o PNG ≤ 2 MB                     | `validatePdfFile`, `validateImageFile` | F2, F3     |
| URL: inicia con https://                                   | `validateHttpsUrl`                     | F2, F3     |
| Consentimientos: casillas no premarcadas                   | `validateConsent`                      | F1, F2, F3 |
| Nombres: 2 a 60 letras (A.2)                               | `validatePersonName`                   | F1         |
| Texto libre: longitud y bloqueo de etiquetas               | `validateText`                         | F2, F3, F4 |

## Ejecutar localmente

Requisitos: Node.js 24.

```bash
npm ci
npm run dev        # http://localhost:3000
npm test           # reglas de negocio (Vitest)
npm run typecheck
npm run e2e        # flujos E2E y accesibilidad (Playwright, usa Chrome instalado)
E2E_BASE_URL=https://empleo-uleam-crisjos-projects.vercel.app npm run e2e   # mismas pruebas contra producción
```

## Estructura

```
src/app/              rutas (páginas delgadas)
src/features/<flujo>/ lógica y pantallas de cada flujo (auth, company, candidate, jobs, matching, admin, home)
src/shared/           dominio, validaciones, almacenamiento simulado y componentes comunes
e2e/                  pruebas de extremo a extremo
docs/                 informes en PDF, mapa de flujos y evidencias (docs/evidencias)
```

Guía para el equipo: [CONTRIBUTING.md](CONTRIBUTING.md). Mapa de flujos: [docs/flows.md](docs/flows.md). Decisiones visuales: [DESIGN.md](DESIGN.md).

## Declaración de uso de herramientas de IA

Durante el desarrollo usamos Claude (Anthropic) mediante Claude Code como asistente de programación. Lo usamos para generar la estructura inicial del proyecto, las reglas de validación con sus pruebas, los componentes de interfaz y esta documentación. El equipo revisó, probó y ajustó todo el código generado, y puede explicar cada parte en la sustentación. Las decisiones de diseño se basan en la investigación con usuarios del equipo y en el Modelo de Gestión. El prototipo no usa modelos de IA en tiempo de ejecución: el emparejamiento por competencias aplica reglas fijas (`src/features/matching/domain.ts`) que comparan solo competencias técnicas y su nivel. Es una ayuda que explica qué coincide y qué falta, exige el consentimiento `uso_ia` (no premarcado, con versión y revocable), no usa atributos protegidos (lo comprueba `src/features/matching/domain.test.ts`) y deja la decisión a las personas, como pide la sección 10.5 del Modelo.
