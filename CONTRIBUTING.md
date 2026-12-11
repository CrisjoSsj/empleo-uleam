# Guía para el equipo

## Dónde va cada cosa

| Necesitas            | Ubicación                                                                                                      |
| -------------------- | -------------------------------------------------------------------------------------------------------------- |
| Una pantalla nueva   | `src/app/<ruta>/page.tsx` (delgada) + componente en `src/features/<flujo>/ui/`                                 |
| Lógica de negocio    | `src/features/<flujo>/domain.ts` como funciones puras `(db, input, ctx) => resultado`, con su `domain.test.ts` |
| Validar un campo     | `src/shared/validation/rules.ts`; no escribas reglas nuevas dentro del componente                              |
| Tipos del Anexo A    | `src/shared/domain/types.ts` (ya están Company, CandidateProfile, Job, Application)                            |
| Cambiar un estado    | `src/shared/domain/workflows.ts` (`canTransitionCompany`, `canTransitionApplication`)                          |
| Leer o guardar datos | `useDatabase()` para leer y `updateDatabase(db => nuevoDb)` para escribir, en `src/shared/storage/store.ts`    |
| Datos de prueba      | `src/shared/storage/seed.ts`; después sube `SEED_VERSION` en `store.ts`                                        |
| Entrada de menú      | `ROLE_NAVIGATION` en `src/shared/ui/navigation.ts` (máximo 5 por rol)                                          |
| Proteger por rol     | `<RequireRole role="empresa">{(user) => …}</RequireRole>`                                                      |
| Estructura de página | `PageHero` + `PageBody` + `Section` de `src/shared/ui/page-shell.tsx`                                          |
| Campo de formulario  | `FormField` (etiqueta, ayuda y error enlazados) + `focusFirstInvalid` al enviar                                |
| Estado con color     | `StatusBadge` con `COMPANY_STATUS`, `JOB_STATUS` o `APPLICATION_STATUS`                                        |

## Reglas

- Escribe primero la prueba que falla y después el código (Vitest para reglas, Playwright para flujos).
- Toda pantalla tiene sus cuatro estados: cargando (esqueleto), vacío (con la siguiente acción), error (qué pasó y qué hacer) y éxito (aviso).
- Datos solo ficticios. Nada real de estudiantes, graduados ni empresas.
- Inmutabilidad: crea copias (`{ ...db, jobs: [...] }`), nunca modifiques en el lugar.
- Textos de la interfaz en español claro; errores junto al campo y con la corrección esperada.
- Cada flujo termina: define sus estados finales en `docs/flows.md` antes de programarlo.

## Commits

- Cada integrante hace commits propios (la rúbrica revisa el historial por persona).
- Formato convencional: `feat(empresa): formulario de registro por pasos`, `fix(auth): …`, `test(ats): …`, `docs: …`.
- Antes de subir: `npm test`, `npm run typecheck` y `npm run e2e` en lo que tocaste.
