# Entregable 2 Diseño centrado en las personas

Borrador pendiente de investigación. El Bloque 1 del Modelo de Gestión identifica a estudiantes y graduados y a empresas privadas y pymes como segmentos. Se propone estudiar ambos para cubrir la búsqueda y postulación a vacantes y el seguimiento de candidaturas. La muestra efectiva, las necesidades y las decisiones se completarán con registros del [protocolo de investigación](evidencias/entregable-2/protocolo.md).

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
