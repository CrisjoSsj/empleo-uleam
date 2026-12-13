# Revisión heurística breve para el Entregable 7

Fecha: 13 de diciembre de 2026. Alcance: pantalla de ingreso y estados de búsqueda de vacantes. Datos de demostración ficticios. Es una revisión de interfaz y código, no una prueba con participantes ni la auditoría WCAG formal.

| ID | Heurística | Hallazgo | Prioridad | Decisión |
| --- | --- | --- | --- | --- |
| H1 | Visibilidad del estado del sistema | Durante el ingreso, el botón cambiaba a «Ingresando…», pero no existía un anuncio de estado dedicado para tecnologías de asistencia. | Media | Añadir `role="status"` con «Validando tus datos…». Commit `8be648f`. |
| H2 | Ayudar a reconocer y recuperarse de errores | El envío con campos vacíos mostraba un único aviso general, sin indicar junto a cada control qué dato faltaba. | Alta | Vincular errores con correo y contraseña y enfocar el primer campo inválido. Commit `c42ba70`. |
| H3 | Control y libertad de la persona | El estado sin coincidencias sugiere probar otra palabra, pero no ofrece un control directo para limpiar la consulta. | Media | Propuesta pendiente: añadir «Limpiar búsqueda» y comprobar la interacción con participantes. |

## Insumos de pruebas con participantes

No se localizaron hojas de participación completadas, consentimientos ni métricas. El protocolo disponible es una plantilla sin aplicar. No se atribuyen estos hallazgos a participantes ni se reportan tasa de éxito, tiempo o SUS.
