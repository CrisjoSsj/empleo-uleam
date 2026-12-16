# Diseño visual

## Brief

- **Para quién y cuándo:** estudiantes de último nivel y graduados de la ULEAM que buscan empleo desde el celular entre clases o en el bus; reclutadores de pymes de Manabí que revisan postulantes en la computadora; la gestora de carrera que verifica empresas.
- **Personalidad:** institucional, no burocrática; confiable, no fría; ágil, no informal.
- **Antirreferencia:** el portal de empleo genérico (azul corporativo, tarjetas blancas iguales) y la versión anterior de este prototipo: una franja roja enorme y tarjetas con borde en todas las pantallas.
- **Referencias:** Handshake (empleo universitario: la búsqueda y las vacantes primero), Welcome to the Jungle (foto y logo al abrir una vacante) y Ashby (embudo de postulantes y decisión fija a un lado).

## Dirección: el puerto

Manabí trabaja junto al mar, y la portada lo muestra con una foto real del puerto de Manta: el título ocupa el cielo y la búsqueda flota sobre el agua. De esa foto salen los colores. El resto de la aplicación es sobrio: la personalidad la ponen las fotos y los logos, no los adornos.

| Tema             | Decisión                                                                                              | Por qué                                                                             |
| ---------------- | ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Tipografía       | Schibsted Grotesk, una sola familia (400 a 700), alojada por `next/font`                              | Nació para un grupo de prensa: carácter en títulos, clara en listas, tildes y ñ     |
| Color dominante  | Blanco; casi negro neutro en modo oscuro                                                              | Superficie de lectura                                                               |
| Color secundario | Verde profundo (`--brand`) en el pie, el avance del perfil y el filtro activo                         | Verde de la ULEAM en pocas zonas grandes                                            |
| Acento           | Verde de acción (`--primary`) en el botón principal, las barras de avance y los enlaces               | Una sola acción principal por pantalla                                              |
| Rojo ULEAM       | Solo en el punto del símbolo y en la marca de la sección activa (`--brand-accent`)                    | Es la firma de la universidad y no se confunde con un error                         |
| Errores          | `--destructive`, siempre con ícono y texto                                                            | El color nunca va solo                                                              |
| Listas           | Filas sobre la página, separadas por líneas; sin cajas                                                | Más contenido visible y menos ruido                                                 |
| Paneles          | Fondo `--muted` sin borde, solo para lo que la persona decide (postular, siguiente paso, autorizar)   | El panel señala dónde actuar                                                        |
| Tarjetas         | Solo «Para tu carrera», con la foto del sector                                                        | Invitan a explorar; el resto son filas                                              |

## Símbolo

La «U» de la universidad recibe un punto rojo: la persona que ocupa su plaza. Vive en `src/shared/ui/brand-mark.tsx` y en `src/app/icon.svg`; los íconos `apple-icon.png` y `favicon.ico` salen de ese SVG. No es un logo oficial de la ULEAM.

## Una composición por rol

- **Candidato:** explora. Búsqueda, avance del perfil, postulaciones con su barra de etapas, vacantes de su carrera y todas las vacantes con filtros al lado.
- **Empresa:** decide. Cuántas personas postularon a cada vacante y cuántas faltan por revisar; el embudo filtra la lista; en la ficha, «Siguiente paso» queda fijo a la derecha y va primero en el celular.
- **Administración:** despacha. Tres bandejas con el plazo a la vista; los indicadores separan lo ya resuelto de lo que sigue esperando fuera de plazo.

## Piezas propias

| Pieza                      | Dónde                                           | Regla                                                             |
| -------------------------- | ----------------------------------------------- | ----------------------------------------------------------------- |
| `SkillLevel`               | Requisitos de la vacante y perfil del candidato | Tres barras crecientes junto al nivel escrito                     |
| `StageBar` y `StageSteps`  | Postulaciones                                   | Siete etapas del Anexo A.7; el estado siempre va escrito          |
| `CompanyLogo` y `Avatar`   | Empresas y personas                             | Empresas en cuadrado, personas en círculo; sin imagen, iniciales  |
| `.on-brand`                | Avance del perfil                               | Cambia los tokens para que los mismos componentes se lean en verde |

## Forma y movimiento

| Token                    | Valor                          | Uso                                |
| ------------------------ | ------------------------------ | ---------------------------------- |
| `--radius-tile`          | 10 px                          | Logos                              |
| `--radius-control`       | 12 px                          | Campos y botones                   |
| `--radius-card`          | 16 px                          | Fotos, paneles y búsqueda          |
| `.rise`                  | 520 ms                         | Solo el título de la portada       |
| Marca de sección activa  | 300 ms, crece desde un extremo | Navegación                         |
| `.pressable`             | escala 0,985 en 120 ms         | Presión                            |
| `ViewTransition`         | salida 140 ms, entrada 320 ms  | Navegación entre rutas             |

Con «reducir movimiento» activado, las entradas pasan a un fundido simple.

## Fotos y logos

- Fotografías reales con licencia Creative Commons, registradas en `src/assets/photos/index.ts` y acreditadas en `/creditos`. Una foto sin autor, licencia y enlace no entra.
- La foto de una vacante ambienta el sector de la empresa (`sector-photo.ts`); no retrata a la empresa, que es ficticia.
- Sin fotos de personas reconocibles ni imágenes generadas que parezcan un lugar real.
- Los logos de `public/logos/` son ficticios y se dibujaron para la demostración.

## Pendiente

- Prueba a ciegas: mostrar una captura desenfocada a alguien externo y preguntar para qué actividad es la app.
