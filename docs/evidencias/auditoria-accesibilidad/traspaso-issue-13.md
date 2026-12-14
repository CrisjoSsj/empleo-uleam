# Hallazgos de la auditoría #12 para la issue #13

Prototipo revisado el 13 de diciembre de 2026 en [el despliegue público](https://empleo-uleam-crisjos-projects.vercel.app/), con Chrome y cuentas ficticias.

## A12-02 · Prioridad alta · Operable · WCAG 2.2 2.4.11 (AA)

En una vista de 360 × 780 px, inicia sesión como «Candidata graduada» y usa Tab hasta llegar a «Términos de uso» y «Política de privacidad» en el pie del panel. La barra inferior empieza en y=723 y cubre ambos enlaces enfocados (y=736,25 a 756,25). El enlace seleccionado y su indicador de foco quedan ocultos.

- Evidencia inicial: [captura del panel con el foco cubierto](foco-cubierto-360.png) y [registro de inspección](inspeccion.json).
- Criterio de aceptación: mostrar ambos enlaces y su indicador de foco al recorrerlos con Tab y Mayús+Tab. Adjuntar evidencia antes y después con la misma vista.

## A12-01 · Prioridad media · Operable · WCAG 2.2 2.4.2 (A)

Entra desde `/ingresar` con «Candidata graduada» y comprueba el título al aparecer «Tus postulaciones» y al estabilizarse el panel. En la primera ejecución axe señaló `document-title: html` en móvil y escritorio. El título vacío se reprodujo de forma intermitente y el título final fue «Mi búsqueda de empleo · Empleo ULEAM».

- Evidencia inicial: [registro de inspección](inspeccion.json) y comprobación de la pantalla estable en `e2e/f3-panel-candidato.spec.ts`.
- Criterio de aceptación: comprobar repetidamente la transición y que la página tenga un título descriptivo cuando se muestra el panel. Registrar el resultado antes y después.

Estado de ambos hallazgos: pendientes de corrección.
