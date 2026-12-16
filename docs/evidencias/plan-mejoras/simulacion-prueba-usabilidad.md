# Simulación de tareas del Entregable 7

**Alcance.** SIM-01 a SIM-03 son comprobaciones sintéticas y automatizadas; no se deben presentar como observaciones humanas. Además, el 14 de diciembre se realizó una prueba individual asistida (n=1), con consentimiento y respuestas SUS, registrada por separado en `registro-ensayo.md` y `sus-ensayo.md`. La asistencia de navegación y el tamaño de muestra limitan la interpretación.

Fecha de ejecución: 13 de diciembre de 2026. Entorno: prototipo local, Chrome headless, viewport móvil. Todos los datos pertenecen a las cuentas ficticias de demostración.

| Escenario ficticio | Tarea | Resultado observado en la simulación | Evidencia |
| --- | --- | --- | --- |
| SIM-01, candidata en móvil | Buscar un término sin coincidencias y recuperarse sin volver al campo superior. | La acción «Limpiar búsqueda» apareció en el estado vacío; al activarla la consulta quedó vacía y reaparecieron 7 vacantes. Éxito automatizado: sí. | `busqueda-vacia-antes.png`, `busqueda-vacia-despues.png` |
| SIM-02, acceso | Enviar el formulario con correo y contraseña vacíos. | Los mensajes aparecen junto a ambos campos y el foco va al primero inválido. Ejercicio de interfaz automatizado. | `ingreso-antes.png`, `ingreso-despues.png` |
| SIM-03, candidata | Ingresar y revisar el título del documento durante la transición. | Cinco transiciones; 146 muestras; cero títulos vacíos después del ajuste. | `inspeccion-auditoria.json`, `a12-01-titulo-despues.json` |

## Prueba individual asistida

Esta sesión es la P01 del Entregable 5, no una adicional.

La participante completó T1 (j-1, vacante híbrida en Manta; 1 s), T2 (guardar «Inmediata» y verificar persistencia; 11 s) y T3 (enviar solicitud a j-6 y comprobar «Enviada»; 10 s). La navegación fue asistida para agilizar el recorrido. Se usó la cuenta ficticia «Candidata graduada»; j-1 ya tenía una postulación previa. Una sola respuesta SUS dio 87,5/100. Véanse las hojas de registro y SUS con código `PRUEBA-INDIVIDUAL`.

La prueba individual asistida del 14/12/2026 completó T1, T2 y T3. Los intentos técnicos previos que dejaron T3 parcial quedan supersedidos por el registro final de la participante; no se cuentan como sesiones adicionales ni como resultados de participantes diferentes.

## Para completar la evaluación real

Las sesiones con participantes están en `../pruebas-usuarios/`: hay tres sesiones documentadas en el Entregable 5 (P01, P02 y P03). Las hojas de P02 y P03 son provisionales hasta cotejarlas con los originales, y el tiempo de P01 en la búsqueda también requiere cotejo.
