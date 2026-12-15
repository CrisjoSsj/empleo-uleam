# Evaluación independiente de severidad · Issue #10

**Código del evaluador:** E03 · Rolando Delgado  **Fecha:** 14/12/2026  **Rol del evaluador:** Evaluador independiente de usabilidad (propuesto)

## Instrucciones

Puntúe cada problema de forma independiente, usando el prototipo y los pasos descritos. No consulte las calificaciones de otros evaluadores ni el informe de severidades mientras completa esta hoja. Asigne severidad de 0 a 4 y escriba una razón breve basada en impacto sobre la tarea y posibilidad de recuperación. Si no puede reproducirlo, anótelo y explique el entorno usado. Devuelva una hoja por separado; no comparta su puntuación con el otro evaluador antes de entregar.

**Escala:** 0 = no es un problema; 1 = detalle cosmético; 2 = dificultad menor; 3 = dificultad grave; 4 = tarea bloqueada sin salida razonable.

**Entorno de reproducción:** consulta web de la página pública y análisis estático de la rama main del repositorio, 14/12/2026. Navegador/versión y tamaño de ventana: no aplican a la inspección estática. URL: https://empleo-uleam.vercel.app/. No se pudo establecer conexión desde el navegador de pruebas (fallo de resolución DNS); no se comprobó el commit desplegado.

**Alcance:** revisión independiente del código fuente de las pantallas y sus controles. Se distingue corroboración estática de reproducción interactiva. No se consultaron puntuaciones de otros evaluadores ni el informe de severidades. Las severidades son propuestas fundamentadas en la rama main; la validación en el despliegue queda pendiente.


## H01 · F1 · Candidato y empresa

**Pantalla:** Verificación de correo (`/verificar-correo`)

**Pasos:** Abrir la ruta sin correo asociado y revisar el control para reenviar el enlace.

**Problema descrito:** El mensaje indica que se solicite un enlace nuevo, pero el botón de reenvío está deshabilitado y no explica cómo recuperar el acceso.

**¿Lo reprodujo?** No mediante interacción. **Resultado o diferencia:** Corroborado en código, no ejecutado. Sin parámetro correo no se identifica un usuario, y el reenvío queda deshabilitado. Existe un enlace a ingreso; allí, con credenciales de una cuenta sin verificar, se ofrece otro reenvío.

**Severidad (0–4):** 3 (según revisión de código). **Justificación:** La verificación se interrumpe y la recuperación no se explica en esa pantalla, pero existe una salida indirecta. No corresponde a un bloqueo absoluto.

**Evidencia:** [verify-email.tsx#L99-L116](https://github.com/CrisjoSsj/empleo-uleam/blob/main/src/features/auth/ui/verify-email.tsx#L99-L116) · [login-form.tsx#L125-L145](https://github.com/CrisjoSsj/empleo-uleam/blob/main/src/features/auth/ui/login-form.tsx#L125-L145)


## H02 · F1 · Administración

**Pantalla:** Ingreso y segundo factor (`/ingresar`)

**Pasos:** Activar Ingresar con teclado para mostrar el formulario del segundo factor; observar el foco y pulsar Tab.

**Problema descrito:** El foco se reinicia en BODY al sustituir el formulario. El campo de código aparece sin foco, aunque Tab lo alcanza en la siguiente pulsación.

**¿Lo reprodujo?** No mediante interacción. **Resultado o diferencia:** Corroboración parcial. El formulario se sustituye por SecondFactorStep sin gestión explícita de foco. El foco en BODY y el orden exacto de Tab requieren prueba real.

**Severidad (0–4):** 2 (según revisión de código). **Justificación:** La pérdida probable de foco dificulta el acceso mediante teclado, pero se puede continuar navegando hasta el campo.

**Evidencia:** [login-form.tsx#L33-L79](https://github.com/CrisjoSsj/empleo-uleam/blob/main/src/features/auth/ui/login-form.tsx#L33-L79) · [login-form.tsx#L119-L134](https://github.com/CrisjoSsj/empleo-uleam/blob/main/src/features/auth/ui/login-form.tsx#L119-L134)


## H03 · F1 · Administración

**Pantalla:** Segundo factor (`/ingresar`)

**Pasos:** Enviar un código incorrecto y luego reemplazarlo por el correcto sin reenviar todavía.

**Problema descrito:** El aviso de error anterior permanece visible mientras el campo contiene el código correcto.

**¿Lo reprodujo?** No mediante interacción. **Resultado o diferencia:** Corroborado en código. El error se guarda al enviar un código incorrecto; la edición del campo cambia el valor sin limpiar el error.

**Severidad (0–4):** 2 (según revisión de código). **Justificación:** El mensaje puede confundir mientras se corrige el código, pero se puede volver a enviar y completar el acceso.

**Evidencia:** [login-form.tsx#L33-L79](https://github.com/CrisjoSsj/empleo-uleam/blob/main/src/features/auth/ui/login-form.tsx#L33-L79)


## H04 · F2 · Administración

**Pantalla:** Revisión de documentos de empresa (`/admin`)

**Pasos:** Abrir el registro ficticio de Valle del Portoviejo y tratar de inspeccionar los archivos listados.

**Problema descrito:** Los documentos solo aparecen como nombres de archivo; la pantalla no permite revisar el contenido ni identifica allí la limitación de la simulación.

**¿Lo reprodujo?** No mediante interacción. **Resultado o diferencia:** Corroborado en código. El panel presenta una lista de nombres, no enlaces ni visor; la carga conserva nombre y tamaño, no el contenido del PDF. No se abrió el registro ficticio en el navegador.

**Severidad (0–4):** 4 (según revisión de código). **Justificación:** La inspección documental propiamente dicha no puede completarse. Es un bloqueo de esa tarea, aunque en la simulación se permite registrar una decisión administrativa sin inspeccionar los archivos.

**Evidencia:** [company-review-panel.tsx#L50-L56](https://github.com/CrisjoSsj/empleo-uleam/blob/main/src/features/company/ui/company-review-panel.tsx#L50-L56) · [company-form.tsx#L226-L235](https://github.com/CrisjoSsj/empleo-uleam/blob/main/src/features/company/ui/company-form.tsx#L226-L235)


## H05 · F2 · Administración

**Pantalla:** Confirmación de rechazo (`/admin`)

**Pasos:** Iniciar el rechazo con un motivo y revisar los controles disponibles antes de confirmar.

**Problema descrito:** Aprobar y Observar siguen activos junto a Confirmar rechazo y Cancelar.

**¿Lo reprodujo?** No mediante interacción. **Resultado o diferencia:** Corroborado en código. Al solicitar confirmación de rechazo se mantienen activos los controles de aprobar y observar; la confirmación solo cambia el texto del botón de rechazo y muestra Cancelar.

**Severidad (0–4):** 3 (según revisión de código). **Justificación:** Las acciones incompatibles siguen disponibles en una decisión sensible y pueden provocar cambios de estado accidentales.

**Evidencia:** [company-review-panel.tsx#L25-L39](https://github.com/CrisjoSsj/empleo-uleam/blob/main/src/features/company/ui/company-review-panel.tsx#L25-L39) · [company-review-panel.tsx#L80-L87](https://github.com/CrisjoSsj/empleo-uleam/blob/main/src/features/company/ui/company-review-panel.tsx#L80-L87)


## H06 · F2 · Administración

**Pantalla:** Aprobación de empresa (`/admin`)

**Pasos:** Aprobar una empresa ficticia y verificar el cambio de estado y los permisos que recibe.

**Problema descrito:** La aprobación se aplica con un clic, saca la empresa de la cola y habilita la publicación sin una confirmación ni deshacer inmediato.

**¿Lo reprodujo?** No mediante interacción. **Resultado o diferencia:** Corroborado en código. Aprobar llama directamente a la resolución; la cola solo incluye estados pendiente y en revisión. La documentación indica que la aprobación habilita publicar. No se ejecutó el cambio de permisos.

**Severidad (0–4):** 3 (según revisión de código). **Justificación:** Una aprobación accidental retira el registro de la cola y habilita acciones de empresa, sin confirmación ni mecanismo inmediato de deshacer en el panel.

**Evidencia:** [company-review-panel.tsx#L25-L39](https://github.com/CrisjoSsj/empleo-uleam/blob/main/src/features/company/ui/company-review-panel.tsx#L25-L39) · [admin-home.tsx#L35-L46](https://github.com/CrisjoSsj/empleo-uleam/blob/main/src/features/admin/ui/admin-home.tsx#L35-L46) · [actions.ts#L30-L39](https://github.com/CrisjoSsj/empleo-uleam/blob/main/src/features/company/actions.ts#L30-L39)


## H07 · F3 · Candidato

**Pantalla:** Edición del perfil por pasos (`/candidato/perfil`)

**Pasos:** Desde el último paso, intentar volver directamente a Datos personales usando el indicador de progreso.

**Problema descrito:** En móvil, los pasos previos no tienen nombres visibles ni navegación directa; hay que retroceder paso a paso.

**¿Lo reprodujo?** No mediante interacción. **Resultado o diferencia:** Corroborado en código. Los nombres de los pasos se ocultan visualmente por debajo del breakpoint sm y los indicadores no son interactivos; Atrás resta un paso.

**Severidad (0–4):** 2 (según revisión de código). **Justificación:** La corrección de un dato previo exige varios pasos, pero el usuario dispone de navegación hacia atrás.

**Evidencia:** [profile-form.tsx#L397-L415](https://github.com/CrisjoSsj/empleo-uleam/blob/main/src/features/candidate/ui/profile-form.tsx#L397-L415) · [profile-form.tsx#L668-L677](https://github.com/CrisjoSsj/empleo-uleam/blob/main/src/features/candidate/ui/profile-form.tsx#L668-L677)


## H08 · F3 · Candidato

**Pantalla:** Certificados (`/candidato/perfil`)

**Pasos:** Adjuntar un PDF ficticio y leer el mensaje y el plazo de verificación.

**Problema descrito:** La interfaz promete revisión de la Unidad en 48 horas aunque la demo no ofrece un flujo administrativo para resolver la verificación.

**¿Lo reprodujo?** No mediante interacción. **Resultado o diferencia:** La premisa del hallazgo no se sostiene en la rama main consultada: el panel de administración lista certificados pendientes y ofrece su revisión; existe un componente para verificar u observar. No se probó la carga ni la decisión en el despliegue.

**Severidad (0–4):** 0 (según revisión de código). **Justificación:** El flujo administrativo cuya ausencia originaba el problema existe en el código actual. No se asigna severidad al hallazgo original en esta versión; el funcionamiento real y el plazo de la simulación deben validarse.

**Evidencia:** [admin-home.tsx#L134-L178](https://github.com/CrisjoSsj/empleo-uleam/blob/main/src/features/admin/ui/admin-home.tsx#L134-L178) · [certificate-review.tsx](https://github.com/CrisjoSsj/empleo-uleam/blob/main/src/features/candidate/ui/certificate-review.tsx)


## H09 · F4 · Empresa

**Pantalla:** Borrador de vacante (`/empresa/vacantes/nueva`)

**Pasos:** Escribir el título, salir del formulario y volver a abrir la ruta con una carga nueva.

**Problema descrito:** No hay guardado de borrador ni confirmación de salida; el título escrito se pierde tras una nueva carga.

**¿Lo reprodujo?** No mediante interacción. **Resultado o diferencia:** Corroborado parcialmente. Los datos nuevos se mantienen en el estado local del formulario; hay guardado manual de borrador en el último paso, pero el enlace de salida no solicita confirmación. Una carga nueva sin guardar inicializa el título vacío.

**Severidad (0–4):** 3 (según revisión de código). **Justificación:** La pérdida de información no guardada sin advertencia obliga a repetir trabajo. El guardado manual existe, pero no protege el texto inicial ni todos los avances antes del último paso.

**Evidencia:** [job-publication-form.tsx#L26-L61](https://github.com/CrisjoSsj/empleo-uleam/blob/main/src/features/jobs/ui/job-publication-form.tsx#L26-L61) · [job-publication-form.tsx#L202-L220](https://github.com/CrisjoSsj/empleo-uleam/blob/main/src/features/jobs/ui/job-publication-form.tsx#L202-L220)


## H10 · F4 · Candidato o visitante

**Pantalla:** Búsqueda sin resultados (`/`)

**Pasos:** Aplicar filtros y una búsqueda que devuelva cero resultados; revisar las acciones para limpiar.

**Problema descrito:** El estado vacío presenta dos botones idénticos Quitar filtros, además del control distinto Limpiar búsqueda.

**¿Lo reprodujo?** No mediante interacción. **Resultado o diferencia:** Corroborado en código. La barra de filtros y el estado sin resultados ofrecen ambos Quitar filtros; el estado vacío añade un control diferente para limpiar la búsqueda.

**Severidad (0–4):** 1 (según revisión de código). **Justificación:** La redundancia añade ruido visual y no bloquea la recuperación de resultados.

**Evidencia:** [job-filters.tsx#L114-L125](https://github.com/CrisjoSsj/empleo-uleam/blob/main/src/features/jobs/ui/job-filters.tsx#L114-L125) · [open-jobs-list.tsx#L59-L75](https://github.com/CrisjoSsj/empleo-uleam/blob/main/src/features/jobs/ui/open-jobs-list.tsx#L59-L75)


## H11 · F2 · Empresa

**Pantalla:** Corrección de registro observado (`/empresa/registro`)

**Pasos:** Tras recibir una observación, abrir el registro para corregir un dato puntual.

**Problema descrito:** Los campos ya enviados aparecen vacíos y hay que reingresar información para corregir solo un dato.

**¿Lo reprodujo?** No mediante interacción. **Resultado o diferencia:** Corroborado en código. El formulario se inicializa desde un borrador local o valores vacíos, sin precargar el registro enviado. Tras un envío exitoso se elimina el borrador. No se simuló una observación en el navegador.

**Severidad (0–4):** 3 (según revisión de código). **Justificación:** Reintroducir los datos de un registro de cinco pasos para corregir un dato supone retrabajo y riesgo de inconsistencias.

**Evidencia:** [company-form.tsx#L180-L195](https://github.com/CrisjoSsj/empleo-uleam/blob/main/src/features/company/ui/company-form.tsx#L180-L195) · [company-form.tsx#L279-L285](https://github.com/CrisjoSsj/empleo-uleam/blob/main/src/features/company/ui/company-form.tsx#L279-L285)


## Observaciones adicionales

Se revisaron los once hallazgos sin consultar evaluaciones ajenas. H01 tiene una recuperación indirecta y H04 bloquea específicamente la inspección del documento. H08 requiere actualizar la descripción original, pues ya existe un flujo de revisión de certificados en main. H09 también requiere precisar que existe guardado manual, aunque no protege cambios sin guardar al salir. No se identificaron nuevos problemas mediante reproducción directa. No se adjuntan capturas ni se declara una prueba interactiva exitosa: el entorno no pudo acceder al despliegue con un navegador de pruebas. Para cerrar la evaluación, comprobar las rutas con las cuentas de demostración y una ventana móvil de 360 px para H07, además de verificar la correspondencia entre main y la versión de Vercel.
