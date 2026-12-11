# Diseño visual

## Brief

- **Para quién y cuándo:** estudiantes de último nivel y graduados de la ULEAM que buscan empleo desde el celular entre clases o en el bus; reclutadores de pymes de Manabí que revisan postulantes en la computadora; la gestora de carrera que verifica empresas.
- **Personalidad:** institucional, confiable, ágil.
- **Antirreferencia:** el portal de empleo genérico (azul corporativo, tarjetas blancas iguales con sombra) y el tema neutro por defecto de shadcn.

## Decisiones

| Tema             | Decisión                                                             | Por qué                                                                             |
| ---------------- | -------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Tipografía       | Fuente del sistema (`system-ui`)                                     | Pantallas de app: tamaño de plataforma, cero carga de fuentes, tildes y ñ completas |
| Color dominante  | Neutro cálido claro / casi negro en oscuro                           | Superficie de lectura                                                               |
| Color secundario | Rojo institucional ULEAM en la franja de marca                       | Identidad de la universidad en pocas zonas grandes                                  |
| Acento           | Verde ULEAM solo en la acción principal, salarios y "abiertas ahora" | Tono distinto al dominante y al rojo de error                                       |
| Errores          | Rojo anaranjado, siempre con ícono y texto                           | El color nunca va solo                                                              |
| Layout           | Franja de marca + hoja de contenido redondeada que se monta encima   | Capas como en apps publicadas (operadoras, Uber)                                    |
| Primer control   | Búsqueda en pastilla de ancho completo                               | La tarea principal del candidato es buscar                                          |
| Listas           | Filas con logo grande, título en dos líneas y datos con ícono        | Patrón de portales de empleo reales (LinkedIn, Computrabajo)                        |
| Carruseles       | Tarjetas al 85 % de ancho con la siguiente asomando                  | Invita a deslizar sin explicar                                                      |
| Logos            | Iniciales en el tamaño final mientras no haya logo                   | Placeholder honesto; A.3.1 hace el logo opcional                                    |

## Tokens de forma y movimiento

| Token              | Valor                         | Uso                       |
| ------------------ | ----------------------------- | ------------------------- |
| `--radius-control` | 12 px                         | Campos y botones          |
| `--radius-tile`    | 14 px                         | Logos                     |
| `--radius-card`    | 20 px                         | Listas y tarjetas         |
| `--radius-sheet`   | 28 px                         | Hoja de contenido         |
| Botón grande       | pastilla                      | Acción principal          |
| `.rise`            | 320 ms, escalonado 50 ms      | Entrada de secciones      |
| `.pressable`       | escala 0,97 en 120 ms         | Presión                   |
| `.live-dot`        | 3,2 s                         | "Vacantes abiertas ahora" |
| `ViewTransition`   | salida 140 ms, entrada 320 ms | Navegación entre rutas    |

Con "reducir movimiento" activado, las entradas pasan a un fundido simple y el punto deja de latir.

## Pendiente

- Logos de las empresas ficticias generados con un modelo de imágenes (rotulados como contenido sintético).
- Prueba a ciegas: mostrar una captura desenfocada a alguien externo y preguntar para qué actividad es la app.
