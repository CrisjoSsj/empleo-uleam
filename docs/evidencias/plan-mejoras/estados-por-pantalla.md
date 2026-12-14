# Verificación de estados por pantalla

Revisión realizada sobre las rutas de `src/app` después del commit `b9174bd` (`mejora(ui): completar estados globales de pantalla`). Se consideran cuatro estados con significado para la pantalla: carga, ausencia de datos o formulario inicial vacío, error recuperable y contenido u operación exitosa. No se inventa una lista vacía para páginas legales sin datos.

## Estados comunes de la aplicación

- **Cargando:** `src/app/loading.tsx` ofrece una estructura de espera para las rutas; las páginas dinámicas y las zonas que leen el navegador mantienen sus skeletons específicos.
- **Error:** `src/app/error.tsx` presenta un mensaje y acción de reintento ante errores inesperados. `StorageStatusNotice` informa de datos locales corruptos o inaccesibles y permite reintentar o continuar con la semilla ficticia. Los fallos de guardado de formularios se muestran junto al campo cuando son errores de campo y como aviso cuando son generales.
- **No encontrado:** `src/app/not-found.tsx` ofrece retorno a inicio. Las vacantes y postulaciones dinámicas conservan mensajes propios cuando el identificador no existe o no pertenece a la cuenta.
- **Éxito:** el contenido válido de la ruta y las confirmaciones de las acciones aparecen en la pantalla correspondiente.

## Matriz de rutas

| Ruta | Cargando | Vacío / ausencia | Error | Éxito |
|---|---|---|---|---|
| `/` | Skeleton de vacantes y empresas durante hidratación; fallback global en navegación. | Sin vacantes y sin empresas verificadas muestran mensajes explicativos. | Aviso compartido ante fallo de lectura local; límites globales para error inesperado. | Vacantes abiertas y empresas aprobadas. |
| `/candidato` | `RequireRole` muestra skeleton hasta resolver la sesión. | Sin postulaciones y sin coincidencias en búsqueda tienen mensajes y acciones de recuperación. | Errores de lectura/guardado compartidos; validaciones de postulación en el formulario. | Postulaciones y vacantes visibles. |
| `/candidato/emparejamiento` | Skeleton de sesión y shell de navegación. | Sin vacantes compatibles o perfil sin competencias tienen mensajes propios. | Consentimiento requerido junto a su control; error de persistencia visible. | Comparaciones y autorización activa. |
| `/empresa` | Skeleton hasta resolver sesión. | Sin registro invita a registrarse; sin vacantes informa que aún no hay publicaciones. | Aviso compartido de almacenamiento; errores de cambios en formularios. | Estado de verificación y vacantes de la empresa. |
| `/empresa/registro` | Skeleton de sesión/rol. | Formulario inicia sin completar y explica los datos por ingresar. | Errores de validación junto a cada campo y aviso general de persistencia. | Registro enviado y estado de revisión en el inicio de empresa. |
| `/empresa/vacantes/[id]` | Fallback `Suspense` y skeleton de postulaciones. | Vacante ausente/no propia y lista sin postulaciones tienen mensajes explicativos. | Error global de ruta o de almacenamiento. | Embudo y postulaciones con filtros por estado. |
| `/empresa/postulaciones/[id]` | Fallback `Suspense` y skeleton de postulación. | Identificador no existente/no propio usa mensaje de recuperación; perfil incompleto tiene texto contextual. | Error global de ruta o de almacenamiento; errores de acciones ATS. | Perfil, historial y acciones de la postulación. |
| `/admin` | Skeleton hasta resolver sesión. | Colas de empresas y vacantes muestran mensajes cuando no hay pendientes. | Error compartido de almacenamiento y errores de revisión. | Colas pendientes y controles de revisión. |
| `/admin/indicadores` | Skeleton de indicadores hasta hidratar datos. | Cada bloque estadístico identifica cuándo aún no hay registros. | Error compartido ante lectura dañada/no disponible. | KPIs y distribuciones por estado. |
| `/vacantes/[id]` | `Suspense` con `JobDetailSkeleton`; panel con skeleton de sesión. | Vacante inexistente/oculta tiene enlace de retorno; vacante cerrada indica que no recibe postulaciones. | Error global de ruta/almacenamiento y errores contextuales al postular. | Detalle de vacante y panel de postulación/estado. |
| `/ingresar` | Fallback `Suspense`; durante envío, botón y región anuncian validación. | Campos vacíos se marcan al enviar. | Error junto al campo para datos faltantes; aviso para credenciales inválidas y segundo factor. | Sesión iniciada y navegación al destino. |
| `/registro` | El formulario comunica el envío pendiente. | Formulario inicial vacío con campos requeridos. | Validaciones junto a campos y errores generales del registro. | Cuenta creada y paso de verificación de correo. |
| `/verificar-correo` | Fallback `Suspense`. | Sin enlaces pendientes ofrece pedir uno nuevo. | Token inválido/vencido y errores de reenvío explicados. | Confirmación de correo verificado. |
| `/salir` | Mensaje y skeleton «Cerrando sesión». | No aplica: no presenta una colección de datos. | Error inesperado capturado por el límite global. | Confirmación y retorno al inicio. |
| `/terminos`, `/privacidad` | Shell de ruta y fallback global durante navegación. | No aplica: contenido legal estático, no una lista de datos. | Error inesperado capturado por el límite global. | Texto legal completo. |
| Ruta desconocida | Fallback global mientras navega. | No aplica: es un estado de ruta inexistente. | Página 404 con explicación y enlace al inicio. | Retorno a la plataforma mediante el enlace. |

## Comprobación automatizada

En `e2e/f4-busqueda-postulacion.spec.ts` se añadieron escenarios para base local vacía, datos corruptos, almacenamiento bloqueado y ruta desconocida. Los casos se ejecutan en viewport móvil de 360 px y escritorio. Resultado de la suite completa tras el cambio: **48/48 E2E**, `npm run typecheck`, `npm run lint` y `npm test` (**179 pruebas**) aprobados.

Los fallos de lectura se provocan deliberadamente en E2E; sus mensajes de consola son parte de esos escenarios. No se usan datos personales reales.
