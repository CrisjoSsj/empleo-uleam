# Entregable 2 Diseño centrado en las personas

Informe en elaboración con evidencia parcial del segmento candidato. El Bloque 1 del Modelo de Gestión identifica a estudiantes y graduados y a empresas privadas y pymes como segmentos. Se propone estudiar ambos para cubrir la búsqueda y postulación a vacantes y el seguimiento de candidaturas. La muestra efectiva, las necesidades y las decisiones se completarán con registros del [protocolo de investigación](evidencias/entregable-2/protocolo.md).

## Evidencia incorporada del 14 de diciembre

El equipo documentó tres sesiones con personas externas en el [registro de pruebas](evidencias/pruebas-usuarios/README.md). La coordinación confirmó el consentimiento por código y conserva los formularios originales en privado. Estas sesiones aportan observaciones sobre las tareas de candidato. Las hojas P02 y P03 son provisionales y el tiempo de P01 en búsqueda requiere cotejo. No consta una entrevista de contexto con el segmento empresa en estos registros.

| Evidencia | Observación sobre el recorrido | Pantalla y decisión por comprobar |
| --- | --- | --- |
| [P01](evidencias/pruebas-usuarios/p01-registro-y-sus.md) | Encontró el estado Enviada después de recibir ayuda en la tarea de postulación y seguimiento. | `/vacantes/[id]` y `/candidato`. Prioridad propuesta **Must**. Mostrar la confirmación de envío y una vía visible para volver a la postulación. |
| [P02](evidencias/pruebas-usuarios/p02-registro-y-sus.md), provisional | La hoja describe una corrección del consentimiento antes de completar el envío. | `/vacantes/[id]`. Prioridad propuesta **Must**. Vincular el mensaje con la casilla y permitir corregir y reenviar. |
| [P03](evidencias/pruebas-usuarios/p03-registro-y-sus.md), provisional | La hoja describe una búsqueda sin resultados y una consulta de la postulación que comenzó en Mi perfil. | `/candidato`. Prioridad propuesta **Should**. Facilitar quitar filtros y dar visibilidad a Tus postulaciones desde Inicio. |

Las [capturas del rediseño](evidencias/rediseno/README.md) muestran cambios de interfaz comprobados mediante inspección. Los registros de las sesiones no identifican qué versión vio cada persona. Queda pendiente reevaluar las mismas tareas en una versión identificada y registrar el resultado antes de atribuir mejoras al rediseño.

Para cerrar la investigación con el mínimo de cinco personas, faltan al menos dos participaciones documentadas y evidencia del segmento empresa. Usar el [guion y la hoja de registro](evidencias/entregable-2/protocolo.md) para obtener contexto, consentimiento y hallazgos de esas sesiones.

## Personas de diseño

| Segmento propuesto | Contexto, objetivos y obstáculos | Evidencia |
| --- | --- | --- |
| Estudiantes o graduados que buscan empleo o prácticas | Pendiente de síntesis | Pendiente |
| Personas que reclutan en empresas privadas o pymes | Pendiente de síntesis | Pendiente |

Para cada perfil, indicar los códigos de participantes que sustentan cada patrón, las diferencias relevantes y el límite de lo observado. Usar nombres ficticios en los perfiles.

## Journey map por segmento

Las etapas siguientes corresponden a las tareas propuestas y a los [flujos del prototipo](flows.md). Se completarán con acciones observadas, expectativas expresadas y dificultades registradas.

| Segmento | Etapas a observar | Evidencia, dificultad y oportunidad de diseño |
| --- | --- | --- |
| Candidato | Buscar → revisar detalle → postular → comprobar estado | Pendiente por etapa |
| Empresa | Abrir vacante → revisar candidaturas → registrar entrevista → confirmar avance | Pendiente por etapa |

## Escenarios que se evaluarán

- **Candidato.** Busca una práctica compatible con su ubicación y modalidad. Termina cuando envía una postulación de prueba y encuentra su estado. Pantallas de búsqueda, detalle `/vacantes/[id]` y seguimiento `/candidato`.
- **Empresa.** Revisa una candidatura de una vacante abierta y programa una entrevista. Termina cuando puede comprobar el nuevo estado y los datos registrados. Pantallas `/empresa/vacantes/[id]` y `/empresa/postulaciones/[id]`.

## Requisitos MoSCoW y decisiones

Asignar **Must** a lo indispensable para completar la tarea, **Should** a lo importante con una alternativa viable, **Could** a una mejora prescindible y **Won’t** a lo que queda fuera de esta entrega. Los elementos de abajo son preguntas de evaluación que se convertirán en requisitos si la evidencia lo respalda.

| Pregunta de evaluación | Pantalla | Hallazgo, prioridad y justificación | Decisión o issue y verificación |
| --- | --- | --- | --- |
| ¿Puede recuperar la búsqueda al quedarse sin resultados? | Inicio y listado de vacantes, `/` | Pendiente | Pendiente |
| ¿Puede confirmar el envío y encontrar su postulación después? | `/vacantes/[id]`, `/candidato` | Pendiente | Pendiente |
| ¿Puede corregir una fecha de entrevista inválida y comprobar el estado final? | `/empresa/postulaciones/[id]` | Pendiente | Pendiente |

Para cada pantalla afectada, revisar cargando, vacío, error y éxito. En formularios, verificar que el error aparezca junto al campo e indique cómo corregirlo. Usar datos ficticios en las pruebas y capturas del prototipo.

## Registro de iteraciones ISO 9241-210

| Iteración | Contexto de uso y fecha | Requisito y evidencia | Solución probada y versión | Resultado observado, decisión y evidencia |
| --- | --- | --- | --- | --- |
| Evaluación inicial del prototipo | Pendiente | Pendiente | Pendiente | Pendiente |
| Evaluación posterior al ajuste | Pendiente | Pendiente | Pendiente | Pendiente |

Registrar las condiciones de cada prueba y enlazar las hojas de registro y las capturas en `docs/evidencias`. Para la segunda evaluación, describir qué se ajustó, qué tarea se repitió y si cambió el resultado.

## Cierre del entregable

Exportar el PDF a `docs` después de incorporar las participaciones, fechar las iteraciones realizadas y verificar los vínculos de cada requisito. Cada integrante debe poder explicar un hallazgo, la prioridad asignada, la decisión de diseño y cómo la evaluó.
