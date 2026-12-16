# Revisión heurística breve para el Entregable 7

Fecha: 13 de diciembre de 2026. Alcance: pantalla de ingreso y estados de búsqueda de vacantes. Datos de demostración ficticios. Es una revisión de interfaz y código, no una prueba con participantes ni la auditoría WCAG formal.

| ID | Heurística | Hallazgo | Prioridad | Decisión |
| --- | --- | --- | --- | --- |
| H1 | Visibilidad del estado del sistema | Durante el ingreso, el botón cambiaba a «Ingresando…», pero no existía un anuncio de estado dedicado para tecnologías de asistencia. | Media | Añadir `role="status"` con «Validando tus datos…». Commit `8be648f`. |
| H2 | Ayudar a reconocer y recuperarse de errores | El envío con campos vacíos mostraba un único aviso general, sin indicar junto a cada control qué dato faltaba. | Alta | Vincular errores con correo y contraseña y enfocar el primer campo inválido. Commit `c42ba70`. |
| H3 | Control y libertad de la persona | El estado sin coincidencias sugiere probar otra palabra, pero no ofrece un control directo para limpiar la consulta. | Media | Propuesta pendiente: añadir «Limpiar búsqueda» y comprobar la interacción con participantes. |

## Comprobación automatizada de A12-01

La auditoría previa registró una lectura inicial de título vacío al entrar a `/candidato`, seguida del título descriptivo. Después del ajuste se midieron cinco transiciones con la cuenta ficticia de candidata, en 360 × 780 px: 146 muestras, ninguna vacía. El registro está en `a12-01-titulo-despues.json`. Esta comprobación automatizada no es una sesión con participante.

## Insumos de pruebas con participantes

El plan se complementa con una prueba individual asistida (n=1), con consentimiento registrado y una respuesta SUS de 87,5/100. La participante completó T1, T2 y T3 con cuenta ficticia; la navegación recibió ayuda para agilizar el recorrido. Los tiempos anotados fueron 1 s, 11 s y 10 s. El registro y SUS están identificados como `PRUEBA-INDIVIDUAL`. Esta muestra pequeña y asistida aporta una observación inicial, no una medida representativa ni sustituye las dos sesiones adicionales previstas.
