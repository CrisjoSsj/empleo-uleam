# Simulación de tareas del Entregable 7

**Simulación sintética, no estudio con participantes.** No hubo personas reclutadas, entrevistas, consentimiento, think-aloud ni citas. No usar este registro como evidencia de participación real ni para calcular SUS o métricas humanas.

Fecha de ejecución: 13 de diciembre de 2026. Entorno: prototipo local, Chrome headless, viewport móvil. Todos los datos pertenecen a las cuentas ficticias de demostración.

| Escenario ficticio | Tarea | Resultado observado en la simulación | Evidencia |
| --- | --- | --- | --- |
| SIM-01, candidata en móvil | Buscar un término sin coincidencias y recuperarse sin volver al campo superior. | La acción «Limpiar búsqueda» apareció en el estado vacío; al activarla la consulta quedó vacía y reaparecieron 7 vacantes. Éxito automatizado: sí. | `busqueda-vacia-antes.png`, `busqueda-vacia-despues.png` |
| SIM-02, acceso | Enviar el formulario con correo y contraseña vacíos. | Los mensajes aparecen junto a ambos campos y el foco va al primero inválido. Ejercicio de interfaz automatizado. | `ingreso-antes.png`, `ingreso-despues.png` |
| SIM-03, candidata | Ingresar y revisar el título del documento durante la transición. | Cinco transiciones; 146 muestras; cero títulos vacíos después del ajuste. | `inspeccion-auditoria.json`, `a12-01-titulo-despues.json` |

## Para completar la evaluación real

Repetir las tareas con al menos tres personas de los segmentos definidos, solicitar consentimiento informado antes de registrar datos, usar códigos anónimos y guardar hojas de registro auténticas. El ejercicio actual solo comprueba el comportamiento del prototipo; no demuestra que las personas entiendan el flujo ni reemplaza las pruebas del Entregable 5.
