# Evaluación independiente de severidad · Issue #10

**Código del evaluador:** E02  **Fecha:** 2026-12-14  **Rol del evaluador:** Johan

## Instrucciones

Puntúe cada problema de forma independiente, usando el prototipo y los pasos descritos. No consulte las calificaciones de otros evaluadores ni el informe de severidades mientras completa esta hoja. Asigne severidad de 0 a 4 y escriba una razón breve basada en impacto sobre la tarea y posibilidad de recuperación. Si no puede reproducirlo, anótelo y explique el entorno usado. Devuelva una hoja por separado; no comparta su puntuación con el otro evaluador antes de entregar.

**Escala:** 0 = no es un problema; 1 = detalle cosmético; 2 = dificultad menor; 3 = dificultad grave; 4 = tarea bloqueada sin salida razonable.

**Entorno de reproducción:** navegador/versión: Chromium 151.0.7922.34 (automatizado con Playwright)  tamaño de ventana: 1280×800 (escritorio) y 390×844 (móvil, en H07)  URL/versión del prototipo: `http://localhost:3107` (`next dev`), repositorio `empleo-uleam`, rama `main`, commit `8fe1afc`; datos semilla en cada corrida

**Método:** cada flujo se reprodujo en el prototipo en ejecución. La evidencia está en la carpeta `evidencia-evaluador-02/` (capturas citadas en cada hallazgo). La referencia al código fuente aparece solo como dato complementario.


## H01 · F1 · Candidato y empresa

**Pantalla:** Verificación de correo (`/verificar-correo`)

**Pasos:** Abrir la ruta sin correo asociado y revisar el control para reenviar el enlace.

**Problema descrito:** El mensaje indica que se solicite un enlace nuevo, pero el botón de reenvío está deshabilitado y no explica cómo recuperar el acceso.

**¿Lo reprodujo?** Sí. **Resultado o diferencia:** El mensaje dice «No hay enlaces pendientes para este correo. Pide uno nuevo.» y «Reenviar enlace» aparece deshabilitado sin explicación. No hay campo para escribir un correo; la única salida es «Ir a ingresar». Evidencia: `H01.png`.

**Severidad (0–4):** 2  **Justificación:** El mensaje contradice al control, pero la persona puede recuperarse desde «Ir a ingresar», que vuelve a ofrecer el reenvío del enlace.


## H02 · F1 · Administración

**Pantalla:** Ingreso y segundo factor (`/ingresar`)

**Pasos:** Activar Ingresar con teclado para mostrar el formulario del segundo factor; observar el foco y pulsar Tab.

**Problema descrito:** El foco se reinicia en BODY al sustituir el formulario. El campo de código aparece sin foco, aunque Tab lo alcanza en la siguiente pulsación.

**¿Lo reprodujo?** Sí. **Resultado o diferencia:** Tras pulsar Enter sobre Ingresar, `document.activeElement` era `BODY`. Después de un Tab pasó a `INPUT#codigo-2fa`. Evidencia: `H02-a.png`, `H02-b.png`.

**Severidad (0–4):** 2  **Justificación:** Quienes usan teclado o lector de pantalla pierden el contexto, pero lo recuperan con una sola pulsación.


## H03 · F1 · Administración

**Pantalla:** Segundo factor (`/ingresar`)

**Pasos:** Enviar un código incorrecto y luego reemplazarlo por el correcto sin reenviar todavía.

**Problema descrito:** El aviso de error anterior permanece visible mientras el campo contiene el código correcto.

**¿Lo reprodujo?** Sí. **Resultado o diferencia:** El aviso «El código no coincide. Revisa los 6 dígitos e intenta de nuevo.» sigue visible con el código correcto escrito. Además, `aria-invalid` siempre fue `false`, de modo que el campo nunca quedó marcado como inválido para tecnologías de apoyo. Evidencia: `H03-a.png`, `H03-b.png`.

**Severidad (0–4):** 2  **Justificación:** La retroalimentación queda desactualizada y genera duda, pero al reenviar el código se resuelve sin perder datos.


## H04 · F2 · Administración

**Pantalla:** Revisión de documentos de empresa (`/admin`)

**Pasos:** Abrir el registro ficticio de Valle del Portoviejo y tratar de inspeccionar los archivos listados.

**Problema descrito:** Los documentos solo aparecen como nombres de archivo; la pantalla no permite revisar el contenido ni identifica allí la limitación de la simulación.

**¿Lo reprodujo?** Sí. **Resultado o diferencia:** Los documentos aparecen como etiquetas de texto («RUC: RUC-valle.pdf», «Nombramiento: nombramiento.pdf», «Cédula del representante: cedula.pdf»), sin enlaces ni botones. El único aviso de simulación es el pie general «Datos 100 % ficticios». Evidencia: `H04.png`.

**Severidad (0–4):** 3  **Justificación:** Revisar los documentos es el núcleo de la aprobación. Sin acceso al contenido ni un aviso de la limitación, quien administra decide sin evidencia.


## H05 · F2 · Administración

**Pantalla:** Confirmación de rechazo (`/admin`)

**Pasos:** Iniciar el rechazo con un motivo y revisar los controles disponibles antes de confirmar.

**Problema descrito:** Aprobar y Observar siguen activos junto a Confirmar rechazo y Cancelar.

**¿Lo reprodujo?** Sí. **Resultado o diferencia:** Es más grave de lo descrito. Con la confirmación pendiente, los cuatro botones están habilitados. En una sesión nueva, pulsar «Aprobar» en ese momento dejó la empresa en estado `aprobada`, y el texto del rechazo se guardó como motivo de la aprobación. Evidencia: `H05-a.png`, `H05-b.png`.

**Severidad (0–4):** 3  **Justificación:** Hay acciones opuestas disponibles en un momento crítico. Un clic equivocado produce la decisión contraria a la intención y no se puede deshacer (ver H06).


## H06 · F2 · Administración

**Pantalla:** Aprobación de empresa (`/admin`)

**Pasos:** Aprobar una empresa ficticia y verificar el cambio de estado y los permisos que recibe.

**Problema descrito:** La aprobación se aplica con un clic, saca la empresa de la cola y habilita la publicación sin una confirmación ni deshacer inmediato.

**¿Lo reprodujo?** Sí. **Resultado o diferencia:** No aparece confirmación ni diálogo. La cola pasa a «0 empresas y 1 vacante esperan revisión», no hay botón de deshacer y el foco cae a `BODY`. Del lado de la empresa, el estado muestra «Aprobada · Ya puedes publicar vacantes.» y abre `/empresa/vacantes/nueva`. Evidencia: `H06-a.png` a `H06-d.png`.

**Severidad (0–4):** 3  **Justificación:** Es una acción de alto impacto que otorga permisos de publicación. Un error no tiene recuperación desde la interfaz, salvo reiniciar la demo.


## H07 · F3 · Candidato

**Pantalla:** Edición del perfil por pasos (`/candidato/perfil`)

**Pasos:** Desde el último paso, intentar volver directamente a Datos personales usando el indicador de progreso.

**Problema descrito:** En móvil, los pasos previos no tienen nombres visibles ni navegación directa; hay que retroceder paso a paso.

**¿Lo reprodujo?** Parcialmente. **Resultado o diferencia:** En móvil (390 px) solo se ven barras de color y el título «Paso 5 de 5: Disponibilidad y visibilidad». En escritorio los nombres sí se ven. En ambos casos los cinco indicadores son elementos `li` sin botón ni enlace, así que la falta de navegación directa no es exclusiva del móvil. Evidencia: `H07-mobile.png`, `H07-desktop.png`.

**Severidad (0–4):** 2  **Justificación:** Hace la edición más lenta y desorienta, pero «Anterior» permite volver sin perder datos.


## H08 · F3 · Candidato

**Pantalla:** Certificados (`/candidato/perfil`)

**Pasos:** Adjuntar un PDF ficticio y leer el mensaje y el plazo de verificación.

**Problema descrito:** La interfaz promete revisión de la Unidad en 48 horas aunque la demo no ofrece un flujo administrativo para resolver la verificación.

**¿Lo reprodujo?** Sí. **Resultado o diferencia:** Al subir `certificado-ficticio.pdf` se anuncia: «La Unidad de Empleabilidad lo verificará en máximo 48 horas laborables.» El panel de administración no tiene ninguna sección para verificar certificados. Evidencia: `H08.png`.

**Severidad (0–4):** 2  **Justificación:** Crea una expectativa que la demo no puede cumplir, pero no bloquea la carga ni el resto del perfil.


## H09 · F4 · Empresa

**Pantalla:** Borrador de vacante (`/empresa/vacantes/nueva`)

**Pasos:** Escribir el título, salir del formulario y volver a abrir la ruta con una carga nueva.

**Problema descrito:** No hay guardado de borrador ni confirmación de salida; el título escrito se pierde tras una nueva carga.

**¿Lo reprodujo?** Sí. **Resultado o diferencia:** «Salir del formulario» es un enlace simple a `/empresa` y no muestra ningún diálogo. Al volver, y también tras recargar, el «Título de la vacante» está vacío y no queda ningún borrador guardado. Evidencia: `H09-a.png`, `H09-b.png`, `H09-c.png`.

**Severidad (0–4):** 3  **Justificación:** Se pierde trabajo en silencio en un formulario de varios pasos, sin advertencia ni forma de recuperarlo.


## H10 · F4 · Candidato o visitante

**Pantalla:** Búsqueda sin resultados (`/`)

**Pasos:** Aplicar filtros y una búsqueda que devuelva cero resultados; revisar las acciones para limpiar.

**Problema descrito:** El estado vacío presenta dos botones idénticos Quitar filtros, además del control distinto Limpiar búsqueda.

**¿Lo reprodujo?** Sí. **Resultado o diferencia:** Con Modalidad = Remoto, Cantón = Manta y la búsqueda «zzzxyz inexistente» aparecen «0 vacantes» y cuatro controles de limpieza a la vez: «Borrar búsqueda» (la X del campo), «Quitar filtros» dos veces y «Limpiar búsqueda». Los dos «Quitar filtros» tienen la misma etiqueta y distinto estilo. Además, el encabezado sigue diciendo «7 abiertas ahora». Evidencia: `H10.png`.

**Severidad (0–4):** 1  **Justificación:** Es redundancia visual; todos los controles funcionan y llevan al mismo resultado.


## H11 · F2 · Empresa

**Pantalla:** Corrección de registro observado (`/empresa/registro`)

**Pasos:** Tras recibir una observación, abrir el registro para corregir un dato puntual.

**Problema descrito:** Los campos ya enviados aparecen vacíos y hay que reingresar información para corregir solo un dato.

**¿Lo reprodujo?** Sí. **Resultado o diferencia:** Como la semilla no incluye una empresa observada, se generó una: el administrador inició la revisión y usó «Observar» sobre Valle del Portoviejo. La empresa ve «Observada», el motivo y «Corregir y reenviar». `/empresa/registro` se abre en el paso 1 con todos los campos vacíos. Evidencia: `H11-a.png`, `H11-b.png`.

**Severidad (0–4):** 3  **Justificación:** Corregir un solo dato obliga a reingresar todo, incluidos los PDF, lo que aumenta el riesgo de errores y de abandono.


## Observaciones adicionales

¿Identificó otro problema reproducible? Incluya flujo, rol, pantalla, pasos, problema, heurística sugerida, severidad y evidencia:

### N1 · F1 · Administración

- **Pantalla:** Segundo factor (`/ingresar`).
- **Pasos:** Ingresar con una cuenta de administración hasta llegar al paso del código.
- **Problema:** El único control del paso es «Confirmar e ingresar», deshabilitado mientras el código está vacío. No hay «Cancelar» ni «Volver» para regresar a las credenciales, por ejemplo si se usó la cuenta equivocada. Solo se sale recargando o navegando a otra ruta.
- **Heurística sugerida:** Control y libertad del usuario.
- **Severidad:** 2. Hay salida, aunque no es evidente ni está dentro del flujo.
- **Evidencia:** `N1.png`.

### N2 · F2 · Administración

- **Pantalla:** Aprobación de empresa (`/admin`).
- **Pasos:** Abrir una empresa pendiente y pulsar «Aprobar».
- **Problema:** El panel desaparece sin ningún mensaje de resultado. Se revisó a los 0,1 s, 0,5 s, 1 s y 3 s: `[role=status]` y la región `aria-live="polite"` siguieron vacías, sin aviso ni `role=alert`, y el foco cayó a `BODY`. Quien usa lector de pantalla no recibe confirmación de que la acción se aplicó.
- **Heurística sugerida:** Visibilidad del estado del sistema.
- **Severidad:** 2. El cambio se infiere por el contador de la cola, pero sin confirmación explícita.
- **Evidencia:** `N2.png`, `H06-b.png`.
