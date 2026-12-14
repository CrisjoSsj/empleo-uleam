# Mapa de flujos

Cada flujo va del disparador hasta que quien lo inició conoce el resultado. Formato: `disparador → pasos (responsable) → estados finales → a quién se avisa`.

## F1 Registro y acceso (hecho)

- **Crear cuenta:** "Crear cuenta" → datos y consentimiento (usuario) → validación A.1/A.2 (sistema) → cuenta `pendiente_verificacion` + enlace de 24 h (sistema) → **fin:** cuenta creada; o error junto al campo (correo ya registrado, datos inválidos) → el usuario ve "Verifica tu correo".
- **Verificar correo:** "Verificar mi correo" en la bandeja simulada → validar enlace (sistema) → **fin:** `activa`, o enlace vencido / usado / inválido con acción para pedir otro → mensaje en pantalla.
- **Ingresar:** correo y contraseña → `prepareLogin` (sistema) → **fin:** sesión abierta y vuelta a la página pedida; o credenciales incorrectas (mensaje genérico), correo sin verificar (botón para reenviar), bloqueo de 15 min tras 5 intentos (hora de desbloqueo) → mensaje en pantalla.
- **Segundo factor (admin):** contraseña válida → código de 6 dígitos con 10 min de vigencia → **fin:** sesión abierta, código incorrecto o vencido (volver a ingresar).
- **Cerrar sesión:** menú de cuenta → `/salir` → **fin:** sesión cerrada, inicio público y aviso "Cerraste sesión".
- **Sesión vencida:** a los 7 días la sesión deja de valer → la pantalla protegida lleva a Ingresar y vuelve a la misma página.

## F2 Registro de empresa y verificación (hecho)

- **Registrar empresa:** cuenta de empresa activa → formulario por pasos A.3.1–A.3.5 con guardado parcial (empresa) → `pendiente` con fecha de envío → **fin:** la empresa ve "En revisión, máximo 48 h laborables".
- **Revisar empresa:** lista "Empresas por verificar" con el plazo restante (administración) → `en_revision` → aprobar, observar o rechazar con motivo (A.17) → **fin:** `aprobada` (se habilita publicar), `observada` (la empresa corrige y reenvía), `rechazada` (motivo visible) → la empresa ve el estado y el motivo en su inicio.
- **Guardar y seguir después:** el borrador se guarda en el navegador por usuario; la autorización de datos nunca se recupera, se da al enviar.
- **Plazo vencido:** más de 48 h sin decisión → la fila se marca "Plazo vencido" en rojo para la administración.

## F3 Perfil del candidato y hoja de vida (en curso)

- **Completar perfil:** inicio del candidato → pasos A.4.1–A.4.5 con porcentaje de avance (candidato) → **fin:** perfil completo; o guardado parcial para seguir después.
- **Hoja de vida PDF:** "Descargar hoja de vida" → PDF generado desde el perfil → **fin:** archivo descargado.

## F4 Vacantes, postulación y seguimiento (en curso)

- **Publicar vacante (A.5, SOP fases 5 y 6):** `/empresa` → «Nueva vacante» (`/empresa/vacantes/nueva`, solo para empresas aprobadas) → datos, requisitos y condiciones → **fin:** borrador guardado o `en_revision` tras confirmar el envío. La empresa ve el resultado en el detalle de su vacante.
- **Curar vacante:** `/admin` → «Vacantes en curaduría» → revisar datos y confirmar una decisión con motivo → **fin:** `publicada` (visible desde la apertura), `observada` (la empresa ve el motivo, corrige en `/empresa/vacantes/[id]/editar` y reenvía) o `rechazada` (la empresa ve el motivo).
- **Gestionar publicación:** `/empresa/vacantes/[id]` → pausar, reanudar o cerrar con confirmación → **fin:** vacante `pausada`, `publicada` o `cerrada`. Al cerrarla, las postulaciones abiertas reciben el motivo y las contrataciones se conservan.
- **Buscar y postular (hecho):** búsqueda y filtros por modalidad, tipo, cantón y salario (candidato o visitante) → detalle `/vacantes/[id]` → el visitante ingresa y vuelve a la misma vacante → postular con carta opcional y consentimiento (A.6) → **fin:** postulación `enviada`; duplicada bloqueada (se muestra el estado en vez del formulario); vacante cerrada sin formulario → el candidato ve el estado en el detalle y en "Tus postulaciones".
- **Retirar postulación (hecho):** "Retirar postulación" con confirmación (candidato) → **fin:** `retirada`; puede volver a postular mientras la vacante siga abierta.
- **Gestionar proceso (ATS, hecho):** inicio de la empresa → vacante `/empresa/vacantes/[id]` con conteo por estado → ficha `/empresa/postulaciones/[id]` → la empresa avanza por A.7 (revisión, preselección, entrevista con fecha futura, modalidad y lugar, evaluación, oferta) → **fin:** `contratada` con registro A.8 (cargo, inicio, contrato y rango, con confirmación), `descartada` con motivo del catálogo (con confirmación) o `retirada` por el candidato → el candidato ve el estado, la entrevista y el motivo en su postulación.
- **Cierre por plazas cubiertas (hecho):** al contratar tantas personas como plazas → la vacante pasa a `cerrada` y las postulaciones abiertas terminan como `descartada` con «Se eligió a otra persona para la plaza» → nadie queda esperando.
- **Confirmar contratación (hecho):** el candidato ve «Confirmar contratación» en su postulación → **fin:** confirmada con fecha; mientras no confirme, la empresa ve «Pendiente de confirmar».
- **Vencimiento:** la fecha de cierre pasa → la vacante deja de listarse como abierta (`isJobOpen`).
- **Consultar indicadores:** menú «Indicadores» (administración) → `/admin/indicadores` → conteo de empresas, vacantes y postulaciones por estado y tiempo de verificación (promedio de horas entre el envío y la decisión, porcentaje dentro de 48 h, empresas esperando y con plazo vencido) → **fin:** la gestora ve los números en texto y barras; sin datos, cada bloque explica cuándo aparecerán.

## Adicional: emparejamiento por competencias (hecho)

- **Activar la comparación:** menú «Comparar competencias» o enlace en el detalle de la vacante → `/candidato/emparejamiento` → autorización `uso_ia` sin premarcar (candidato) → se guarda versión, fecha, hora e IP simulada, con registro en la bitácora (sistema) → **fin:** comparación activa; sin marcar la casilla, error junto al campo; si no se puede guardar, aviso con qué hacer.
- **Ver la comparación:** autorización vigente → cada competencia técnica de la vacante aparece como «Cumple», «Nivel menor» o «No está en el perfil», separada en obligatoria o deseable (sistema) → **fin:** el candidato decide si postula; la comparación nunca bloquea la postulación. Sin vacantes abiertas o sin competencias en el perfil, la pantalla explica por qué está vacía.
- **Revisar como empresa:** `/empresa/postulaciones/[id]` → la comparación aparece solo si el candidato mantiene su autorización → **fin:** una persona de la empresa revisa el perfil y decide; el resultado no ordena, descarta ni cambia el estado de la postulación.
- **Retirar la autorización:** «Retirar autorización» con confirmación (candidato) → **fin:** ni el candidato ni las empresas ven la comparación; las postulaciones siguen igual y puede activarla de nuevo.
- **Texto nuevo:** al subir `MATCHING_CONSENT_VERSION`, la autorización anterior deja de valer y se vuelve a pedir.

## Datos de demostración

- **Restablecer:** botón en el inicio con confirmación → **fin:** semilla restaurada y sesión cerrada.
- **Semilla nueva:** al subir `SEED_VERSION` en `src/shared/storage/store.ts`, cada navegador carga la semilla nueva en su próxima visita.
