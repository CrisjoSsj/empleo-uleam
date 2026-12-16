# Evidencias del plan de mejoras

Las capturas comparativas usan una vista móvil de 360 × 780 px para los enlaces del pie y el formulario de ingreso; el estado de validación usa 390 × 844 px. Se emplearon exclusivamente las cuentas ficticias del prototipo.

- `foco-pie-antes.png` y `foco-pie-despues.png`: A12-02 de la auditoría WCAG 2.2.
- `ingreso-antes.png` y `ingreso-despues.png`: envío del ingreso con los campos vacíos.
- `validacion-cargando-antes.png` y `validacion-cargando-despues.png`: respuesta retrasada para comparar el estado de envío.
- `traspaso-auditoria.md` e `inspeccion-auditoria.json`: registro original de A12-01 y A12-02.
- `a12-01-titulo-despues.json`: cinco transiciones posteriores, 146 muestras y cero títulos vacíos.
- `a12-01-titulo-despues.png`: estado estable posterior a la navegación.
- `busqueda-vacia-antes.png` y `busqueda-vacia-despues.png`: quinta mejora, recuperación en el mensaje de cero resultados.
- `simulacion-prueba-usabilidad.md`: escenarios sintéticos, expresamente no equivalentes a participación real.
- `h04-antes.png`, `origen-07-antes-de-aprobar.png`, `h09-antes.png` y `origen-14-correccion-sin-datos-previos.png`: capturas iniciales enlazadas a H04, H06, H09 y H11 de la evaluación heurística consolidada en la PR #31.
- `h04-limitacion-tecnica.png`: aviso añadido en `/admin`; deja visible que el contenido de los PDF no existe en el prototipo. H04 sigue abierto porque no se puede inspeccionar el documento.
- `h06-despues.png`: diálogo que pide confirmar la empresa antes de aprobarla.
- `h11-despues.png`: formulario de empresa observada con la información remitida recuperada.
- H09 no tiene captura posterior: la ruta `/empresa/vacantes/nueva` y su formulario no existen en el checkout, por lo que queda fuera hasta implementar ese flujo.
- `revision-heuristica.md`: inspección de las decisiones de retroalimentación y recuperación del prototipo.
- `estados-por-pantalla.md`: matriz de estados aplicables por ruta, estados compartidos y resultado de las verificaciones automatizadas tras `b9174bd`.

Las capturas son evidencia visual de interfaz; no sustituyen los registros individuales. El protocolo ya se aplicó en una sesión asistida (n=1); faltan dos participantes para completar la muestra prevista.
