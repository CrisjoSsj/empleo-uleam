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

- **Completar perfil (hecho):** «Mi perfil» o «Completar perfil» en el inicio del candidato → `/candidato/perfil` con los pasos A.4.1–A.4.5 y el porcentaje de avance; cada «Siguiente» valida el paso con las reglas A.1 y los catálogos y lo guarda (candidato) → **fin:** perfil al 100 % (cinco secciones de 20 %); o error junto al campo con la corrección (cédula, celular, fechas dd/mm/aaaa que no pueden ser futuras, al menos 15 años de edad, rango de fechas, enlace https, al menos una competencia técnica y una blanda, al menos una experiencia o «Todavía no tengo experiencia») y foco en el primero → el candidato ve el porcentaje, lo que le falta y el estado de visibilidad en su inicio y en el perfil, con el aviso «Tu perfil está completo…».
- **Guardar y seguir después (hecho):** botón en cada paso → valida la sección y la guarda en la base, no en un borrador (candidato) → **fin:** «Guardado a las HH:MM»; al volver (recargando o navegando dentro de la aplicación), el formulario retoma en la primera sección incompleta con los datos guardados, sin cambios sin guardar ni errores anteriores; con datos inválidos no guarda y el error queda junto al campo.
- **Visibilidad del perfil (hecho):** casilla opcional y sin premarcar en el paso 5, con la versión de la política de privacidad (candidato) → consentimiento `perfil_visible` con versión, fecha e IP simulada, y registro en bitácora (sistema) → **fin:** «Visible para empresas» si el perfil está completo; sin autorización el perfil puede estar completo pero queda «No visible para empresas»; «Retirar autorización» con confirmación guarda la fecha de retiro y deja el foco en la casilla para volver a autorizar; si cambia la versión de la política, la autorización anterior deja de contar y se pide de nuevo → el candidato ve el estado en su inicio y en el perfil.
- **Certificados (hecho):** «Agregar un certificado» en `/candidato/perfil`, fuera de los pasos (candidato) → PDF de máximo 5 MB o imagen JPG o PNG de máximo 2 MB, hasta 10 por persona; se guardan solo el nombre, el tipo y el tamaño, nunca el contenido, con registro en bitácora (sistema) → **fin:** certificado «En verificación» con «Respuesta hasta el dd/mm/aaaa a las hh:mm» (48 horas laborables de la fase 4 del SOP: lunes a viernes de 08:00 a 16:00, sin contar feriados) y aviso de éxito; o error junto al campo con el formato o el tamaño esperado y foco en él, sin agregar nada; «Quitar» con confirmación lo retira y deja el foco en el campo para agregar otro → el candidato ve el estado (En verificación, Verificado u Observado) en la lista y en su hoja de vida. La verificación es simulada: la administración todavía no tiene pantalla para resolverla.
- **Hoja de vida PDF (hecho):** «Descargar hoja de vida» en `/candidato/perfil` (candidato) → con datos personales, formación, competencias y experiencia guardados (las mismas secciones que para postular), el navegador arma un PDF A4 estandarizado con código propio: nombre y contacto, resumen, formación, competencias, experiencia, disponibilidad y certificados con su estado, sin cédula ni fecha de nacimiento (sistema) → **fin:** archivo `hoja-de-vida-<nombres-apellidos>.pdf` descargado con aviso «Se descargó tu hoja de vida»; sin esas secciones no se ofrece la descarga y se dice cuáles faltan → el candidato lo ve en la sección «Hoja de vida» del perfil.

## F4 Vacantes, postulación y seguimiento (en curso)

- **Publicar vacante (A.5, SOP fases 5 y 6):** `/empresa` → «Nueva vacante» (`/empresa/vacantes/nueva`, solo para empresas aprobadas) → datos, requisitos y condiciones → **fin:** borrador guardado o `en_revision` tras confirmar el envío. La empresa ve el resultado en el detalle de su vacante.
- **Curar vacante:** `/admin` → «Vacantes en curaduría» → revisar datos y confirmar una decisión con motivo → **fin:** `publicada` (visible desde la apertura), `observada` (la empresa ve el motivo, corrige en `/empresa/vacantes/[id]/editar` y reenvía) o `rechazada` (la empresa ve el motivo).
- **Gestionar publicación:** `/empresa/vacantes/[id]` → pausar, reanudar o cerrar con confirmación → **fin:** vacante `pausada`, `publicada` o `cerrada`. Al cerrarla, las postulaciones abiertas reciben el motivo y las contrataciones se conservan.
- **Buscar y postular (hecho):** búsqueda y filtros por modalidad, tipo, cantón y salario (candidato o visitante) → detalle `/vacantes/[id]` → el visitante ingresa y vuelve a la misma vacante → postular con carta opcional y consentimiento (A.6), con el perfil completo en datos personales, formación, competencias y experiencia (la disponibilidad no se exige) → **fin:** postulación `enviada`; sin esas secciones, la vacante dice cuáles faltan y enlaza a «Completar mi perfil»; duplicada bloqueada (se muestra el estado en vez del formulario); vacante cerrada sin formulario → el candidato ve el estado en el detalle y en "Tus postulaciones".
- **Retirar postulación (hecho):** "Retirar postulación" con confirmación (candidato) → **fin:** `retirada`; puede volver a postular mientras la vacante siga abierta.
- **Gestionar proceso (ATS, hecho):** inicio de la empresa → vacante `/empresa/vacantes/[id]` con conteo por estado → ficha `/empresa/postulaciones/[id]` → la empresa avanza por A.7 (revisión, preselección, entrevista con fecha futura, modalidad y lugar, evaluación, oferta) → **fin:** `contratada` con registro A.8 (cargo, inicio, contrato y rango, con confirmación), `descartada` con motivo del catálogo (con confirmación) o `retirada` por el candidato → el candidato ve el estado, la entrevista y el motivo en su postulación.
- **Cierre por plazas cubiertas (hecho):** al contratar tantas personas como plazas → la vacante pasa a `cerrada` y las postulaciones abiertas terminan como `descartada` con «Se eligió a otra persona para la plaza» → nadie queda esperando.
- **Confirmar contratación (hecho):** el candidato ve «Confirmar contratación» en su postulación → **fin:** confirmada con fecha; mientras no confirme, la empresa ve «Pendiente de confirmar».
- **Vencimiento:** la fecha de cierre pasa → la vacante deja de listarse como abierta (`isJobOpen`).
- **Consultar indicadores:** menú «Indicadores» (administración) → `/admin/indicadores` → conteo de empresas, vacantes y postulaciones por estado y tiempo de verificación (promedio de horas entre el envío y la decisión, porcentaje dentro de 48 h, empresas esperando y con plazo vencido) → **fin:** la gestora ve los números en texto y barras; sin datos, cada bloque explica cuándo aparecerán.

## Adicional: emparejamiento por competencias (hecho)

- **Activar la comparación:** menú «Comparar competencias» o enlace en el detalle de la vacante → `/candidato/emparejamiento` → autorización `uso_ia` sin premarcar (candidato) → se guarda versión, fecha, hora e IP simulada, con registro en la bitácora (sistema) → **fin:** comparación activa; sin marcar la casilla, error junto al campo; si no se puede guardar, aviso con qué hacer.
- **Ver la comparación:** autorización vigente → cada competencia técnica de la vacante aparece como «Cumple», «Nivel menor» o «No está en el perfil», separada en obligatoria o deseable (sistema) → **fin:** el candidato decide si postula; la comparación nunca bloquea la postulación. Sin vacantes abiertas o sin competencias en el perfil, la pantalla explica por qué está vacía; sin competencias, enlaza a «Completar mi perfil», porque también hacen falta para postular.
- **Revisar como empresa:** `/empresa/postulaciones/[id]` → la comparación aparece solo si el candidato mantiene su autorización → **fin:** una persona de la empresa revisa el perfil y decide; el resultado no ordena, descarta ni cambia el estado de la postulación.
- **Retirar la autorización:** «Retirar autorización» con confirmación (candidato) → **fin:** ni el candidato ni las empresas ven la comparación; las postulaciones siguen igual y puede activarla de nuevo.
- **Texto nuevo:** al subir `MATCHING_CONSENT_VERSION`, la autorización anterior deja de valer y se vuelve a pedir.

## Datos de demostración

- **Restablecer:** botón en el inicio con confirmación → **fin:** semilla restaurada y sesión cerrada.
- **Semilla nueva:** al subir `SEED_VERSION` en `src/shared/storage/store.ts`, cada navegador carga la semilla nueva en su próxima visita.
