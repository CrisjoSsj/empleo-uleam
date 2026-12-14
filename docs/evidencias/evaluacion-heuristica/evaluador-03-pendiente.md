# Evaluación independiente de severidad · Issue #10

**Código del evaluador:** __________  **Fecha:** __________  **Rol del evaluador:** __________

## Instrucciones

Puntúe cada problema de forma independiente, usando el prototipo y los pasos descritos. No consulte las calificaciones de otros evaluadores ni el informe de severidades mientras completa esta hoja. Asigne severidad de 0 a 4 y escriba una razón breve basada en impacto sobre la tarea y posibilidad de recuperación. Si no puede reproducirlo, anótelo y explique el entorno usado. Devuelva una hoja por separado; no comparta su puntuación con el otro evaluador antes de entregar.

**Escala:** 0 = no es un problema; 1 = detalle cosmético; 2 = dificultad menor; 3 = dificultad grave; 4 = tarea bloqueada sin salida razonable.

**Entorno de reproducción:** navegador/versión: __________  tamaño de ventana: __________  URL/versión del prototipo: __________


## H01 · F1 · Candidato y empresa

**Pantalla:** Verificación de correo (`/verificar-correo`)

**Pasos:** Abrir la ruta sin correo asociado y revisar el control para reenviar el enlace.

**Problema descrito:** El mensaje indica que se solicite un enlace nuevo, pero el botón de reenvío está deshabilitado y no explica cómo recuperar el acceso.

**¿Lo reprodujo?** Sí / No. **Resultado o diferencia:** ______________________________

**Severidad (0–4):** ____  **Justificación:** __________________________________________


## H02 · F1 · Administración

**Pantalla:** Ingreso y segundo factor (`/ingresar`)

**Pasos:** Activar Ingresar con teclado para mostrar el formulario del segundo factor; observar el foco y pulsar Tab.

**Problema descrito:** El foco se reinicia en BODY al sustituir el formulario. El campo de código aparece sin foco, aunque Tab lo alcanza en la siguiente pulsación.

**¿Lo reprodujo?** Sí / No. **Resultado o diferencia:** ______________________________

**Severidad (0–4):** ____  **Justificación:** __________________________________________


## H03 · F1 · Administración

**Pantalla:** Segundo factor (`/ingresar`)

**Pasos:** Enviar un código incorrecto y luego reemplazarlo por el correcto sin reenviar todavía.

**Problema descrito:** El aviso de error anterior permanece visible mientras el campo contiene el código correcto.

**¿Lo reprodujo?** Sí / No. **Resultado o diferencia:** ______________________________

**Severidad (0–4):** ____  **Justificación:** __________________________________________


## H04 · F2 · Administración

**Pantalla:** Revisión de documentos de empresa (`/admin`)

**Pasos:** Abrir el registro ficticio de Valle del Portoviejo y tratar de inspeccionar los archivos listados.

**Problema descrito:** Los documentos solo aparecen como nombres de archivo; la pantalla no permite revisar el contenido ni identifica allí la limitación de la simulación.

**¿Lo reprodujo?** Sí / No. **Resultado o diferencia:** ______________________________

**Severidad (0–4):** ____  **Justificación:** __________________________________________


## H05 · F2 · Administración

**Pantalla:** Confirmación de rechazo (`/admin`)

**Pasos:** Iniciar el rechazo con un motivo y revisar los controles disponibles antes de confirmar.

**Problema descrito:** Aprobar y Observar siguen activos junto a Confirmar rechazo y Cancelar.

**¿Lo reprodujo?** Sí / No. **Resultado o diferencia:** ______________________________

**Severidad (0–4):** ____  **Justificación:** __________________________________________


## H06 · F2 · Administración

**Pantalla:** Aprobación de empresa (`/admin`)

**Pasos:** Aprobar una empresa ficticia y verificar el cambio de estado y los permisos que recibe.

**Problema descrito:** La aprobación se aplica con un clic, saca la empresa de la cola y habilita la publicación sin una confirmación ni deshacer inmediato.

**¿Lo reprodujo?** Sí / No. **Resultado o diferencia:** ______________________________

**Severidad (0–4):** ____  **Justificación:** __________________________________________


## H07 · F3 · Candidato

**Pantalla:** Edición del perfil por pasos (`/candidato/perfil`)

**Pasos:** Desde el último paso, intentar volver directamente a Datos personales usando el indicador de progreso.

**Problema descrito:** En móvil, los pasos previos no tienen nombres visibles ni navegación directa; hay que retroceder paso a paso.

**¿Lo reprodujo?** Sí / No. **Resultado o diferencia:** ______________________________

**Severidad (0–4):** ____  **Justificación:** __________________________________________


## H08 · F3 · Candidato

**Pantalla:** Certificados (`/candidato/perfil`)

**Pasos:** Adjuntar un PDF ficticio y leer el mensaje y el plazo de verificación.

**Problema descrito:** La interfaz promete revisión de la Unidad en 48 horas aunque la demo no ofrece un flujo administrativo para resolver la verificación.

**¿Lo reprodujo?** Sí / No. **Resultado o diferencia:** ______________________________

**Severidad (0–4):** ____  **Justificación:** __________________________________________


## H09 · F4 · Empresa

**Pantalla:** Borrador de vacante (`/empresa/vacantes/nueva`)

**Pasos:** Escribir el título, salir del formulario y volver a abrir la ruta con una carga nueva.

**Problema descrito:** No hay guardado de borrador ni confirmación de salida; el título escrito se pierde tras una nueva carga.

**¿Lo reprodujo?** Sí / No. **Resultado o diferencia:** ______________________________

**Severidad (0–4):** ____  **Justificación:** __________________________________________


## H10 · F4 · Candidato o visitante

**Pantalla:** Búsqueda sin resultados (`/`)

**Pasos:** Aplicar filtros y una búsqueda que devuelva cero resultados; revisar las acciones para limpiar.

**Problema descrito:** El estado vacío presenta dos botones idénticos Quitar filtros, además del control distinto Limpiar búsqueda.

**¿Lo reprodujo?** Sí / No. **Resultado o diferencia:** ______________________________

**Severidad (0–4):** ____  **Justificación:** __________________________________________


## H11 · F2 · Empresa

**Pantalla:** Corrección de registro observado (`/empresa/registro`)

**Pasos:** Tras recibir una observación, abrir el registro para corregir un dato puntual.

**Problema descrito:** Los campos ya enviados aparecen vacíos y hay que reingresar información para corregir solo un dato.

**¿Lo reprodujo?** Sí / No. **Resultado o diferencia:** ______________________________

**Severidad (0–4):** ____  **Justificación:** __________________________________________


## Observaciones adicionales

¿Identificó otro problema reproducible? Incluya flujo, rol, pantalla, pasos, problema, heurística sugerida, severidad y evidencia: ______________________________
