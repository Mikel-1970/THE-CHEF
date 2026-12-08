# Alcance final solicitado · 3/11/2026

Baseline publicada antes de esta petición: v104. V1 se conserva como referencia cerrada previamente; el usuario condiciona ahora el cierre final a completar los nuevos cambios.

## Decisiones

- Biblioteca compartida: 244 recetas canónicas, 1.069 pasos. Una imagen por paso, generada una vez y reutilizada. Estimación de salida a 0,006 USD: 6,41 USD más prompts, no factura real.
- Nuevas recetas: preparar las imágenes al pulsar Ver elaboración; mostrar el avatar animado y progreso hasta terminar. Conservar la receta escrita y las imágenes correctas ante cancelación/fallo. PDF incluye las fotos existentes y nunca genera IA por sí solo.
- Cola persistente, una imagen por minuto como objetivo conservador, pausa administrativa y sin reintentos automáticos ante resultado incierto. No se afirma que esté ejecutándose.
- Gestión administrativa: listar/editar/desactivar usuarios, gestionar planes y selección gratuita; eliminación con comprobaciones y confirmación explícita. Proteger al propietario y exigir autorización en backend, nunca por correo/metadatos editables del cliente.
- Gratuita: tres recetas por cada uno de los quince tipos de biblioteca y diez usos iniciales de IA por cuenta (interpretación de la ausencia de renovación mensual indicada).
- Economy: biblioteca completa, cinco generaciones de recetas mensuales, 3,99 EUR/mes o 44,99 EUR/año.
- Pro: biblioteca completa, treinta generaciones mensuales, 5,99 EUR/mes o 64,99 EUR/año.
- Plus: futuro plan nutricional y agenda semanal, no disponible, precio pendiente.
- Se priorizan los precios anuales expresos: ahorro Economy 2,89 EUR/año (6,04%); Pro 6,89 EUR/año (9,59%). No anunciar 5% y 10% exactos. El cupo mensual no pasa a ser anual por el pago anual.
- Las fotos de pasos y llamadas auxiliares no deben consumir unidades de «receta generada» como si fueran nuevas recetas: separar contadores y presupuestos antes de activar las cuotas.

## Estado real

Panel visual de planes y gestión administrativa preparados para publicación; administración muestra pendiente de activación al no existir su backend. Sin contratación, nuevos cobros ni activación de las nuevas cuotas. Se mantiene el acceso beta actual y las recetas existentes. Exportador reproducible del catálogo en `scripts/export-library.mjs`.

Checklist del chat: 244 recetas reales, 15 tipos, máximo tres seleccionadas por tipo, exportación de IDs y títulos; almacenamiento local con aviso si el navegador no lo permite. Esta selección no modifica producción por sí sola.

BLOQUEADO: activación de nuevas tablas y funciones de Supabase. Primer intento de `library_steps_admin_plans`: confirmación caducada. Segundo intento: llamada interrumpida por el usuario sin resultado de ejecución. Lectura posterior confirma `library_step_jobs` y `membership_plans` inexistentes. No se ha sorteado la confirmación por otra vía.

El entorno se reinició durante esa espera. Los primeros borradores locales no confirmados de cola/administración no quedaron versionados; se reconstruyeron después y están incluidos en este cambio. Se recuperó la baseline Git `c191736ccc3e154c244a1f1232b227a1752e733d`. No se atribuyen pruebas de build o backend a esos borradores perdidos.

Tras recuperar la baseline se reconstruyeron migración, worker, interfaz administrativa y preparación diferida, protegidos por un indicador de activación que permanece apagado en ausencia del esquema. Pruebas con proveedor simulado de acceso, reserva/finalización y ausencia de reintentos superadas; no sustituyen pruebas reales de RLS ni SQL. PENDIENTE: completar confirmación nativa, aplicar y probar migración, sembrar catálogo, desplegar funciones, verificar permisos y primera imagen real antes de programar el lote. La activación posterior está descrita en `ops/activate-library-step-queue.sql`, NO ejecutada. Las cuotas comerciales requieren implementación separada antes del lanzamiento. No activar restricciones comerciales mientras la biblioteca siga distribuida íntegra en el bundle del cliente: mover entrega de contenido a una ruta autorizada en servidor antes de considerar los planes protegidos.

No se han generado las 1.069 imágenes, iniciado una cola, borrado usuarios ni activado suscripciones durante esta petición. No declarar terminado este alcance ni el cierre final de V1.

## Comprobaciones de la candidata

`npm run validate` completo superado tras recuperar y reconstruir el alcance. Pruebas adicionales del worker y acceso administrativo con proveedores simulados superadas; incluidas en el recorrido futuro. Panel mensual/anual comprobado en navegador: 3,99/44,99 EUR y 5,99/64,99 EUR, saldos 5/30 mensuales. Checklist: máximo de tres en Salsas, cuarta opción bloqueada, exportación de IDs/títulos y selección conservada tras recargar comprobados en el navegador de QA. No se atribuye ese almacenamiento a cualquier navegador del usuario.

El acceso nuevo de Administración muestra de forma expresa la activación pendiente en producción. Las operaciones de datos no están disponibles antes de aprobar el esquema y desplegar sus funciones. No se ha intentado borrar de nuevo las dos cuentas de ensayo previamente bloqueadas.

## Publicación parcial

Paneles y código protegido por indicador de activación publicados en **v105**, commit `93c26f5ac4a301894474c7d2d8cf4c9fc67a0b92`, versión `appgprj_6aa3e640a9d081919645f6d363a18856~appgver_c3d62237176081918c0d77aa47b3945f`, despliegue `appgdep_6aea27b18fe881919738f9a3384a1557` con estado `succeeded`. La interfaz no simula usuarios ni progreso; comunica backend pendiente. La elaboración conserva apertura normal mientras `get_step_feature_status` no esté activado.

Ajuste posterior del exportador: aplicar también la revisión editorial de alta cocina que usa el catálogo real. Recuento final: **244 recetas y 1.069 pasos**, salida estimada 6,414 USD (aprox. 6,41 USD) más prompts. No se ha sembrado un catálogo incorrecto ni generado imágenes. El checklist mantiene los mismos 244 IDs y títulos.

Antes de activar administración, desplegar también todos los endpoints que importan `_shared/paid-access.ts` con el rechazo de cuentas `banned_until` todavía vigentes: ban de Auth no equivale por sí solo a revocar cada JWT previamente emitido. El código del guard está preparado, no desplegado. La publicación de frontend no despliega funciones Supabase.

## Activación real posterior · 3/11/2026

Bloqueo resuelto al presentar de nuevo la migración con nombre `library_steps_activation`. Resultado nativo `success:true`. No se modificaron permisos del conector ni se requirió ejecución manual del archivo SQL.

Catálogo sembrado: 244 recetas, 1.069 pasos con la revisión editorial aplicada. Generador `library-steps` ACTIVE v1, `chef-media` ACTIVE v9 y `admin-users` ACTIVE v1. Primera generación real por proveedor y almacenamiento comprobados: una fila ready y un objeto en bucket privado. No se atribuye revisión visual de esa imagen.

Cola activada: `mesa-library-step-images`, cron job 3, cada minuto, active=true. Configuración enabled=true, feature_ready=true, max_images=1100. Primer corte: 1 lista, 1.068 en cola. Este recuento cambia durante el trabajo. El proceso persiste en Supabase y no depende de mantener abierto el chat. Preparación diferida ya habilitada en frontend v105 mediante el indicador remoto.

Administración: esquema/RPC y endpoint desplegados; pendiente comprobación física por el propietario. No se han editado ni eliminado usuarios. Planes comerciales y cuotas de recetas siguen en preparación, sin cobros. Antes de considerar completa la desactivación administrativa en todos los endpoints, conservar el seguimiento del despliegue del guard de cuentas suspendidas en el resto de funciones que usan paid-access.

Permisos comprobados: anon no lee jobs ni ejecuta administración/reserva; authenticated no reserva trabajos; bucket privado; RPC administrativa verifica propietario. Advisors: nuevas tablas internas sin política de lectura directa intencionadamente, sin permisos anon/authenticated; RPC SECURITY DEFINER administrativas con guard de propietario. Advertencias antiguas de pg_net y contraseñas conservadas. Referencias: https://supabase.com/docs/guides/database/database-linter?lint=0008_rls_enabled_no_policy y https://supabase.com/docs/guides/database/database-linter?lint=0029_authenticated_security_definer_function_executable . No se certifica ausencia universal de problemas.

## 3/11/2026 · Elaboración sin espera y lote completo

APORTADO: vídeo de Ají de gallina; aparece la foto final antes de cargar el paso y sobra el pie «Paso N / Referencia del plato». Nueva decisión: abrir elaboración solo consulta imágenes preparadas. Las nuevas recetas preparan sus imágenes al crearse.

IMPLEMENTADO: CookingStepPhoto no utiliza la foto final como sustitución, no muestra pie, oculta imágenes del paso anterior durante la carga y libera URLs tardías. Se conserva la ficha superior y el texto de instrucciones de cocina. Ver elaboración navega directamente y se retira el panel de ensayo Ajoblanco. La preparación de imágenes principal/importada prepara también todos los pasos de recetas nuevas, reutiliza los ya guardados, informa del avance y respeta cancelación y límites de tiempo antes del registro. La biblioteca compartida queda fuera de esta generación individual.

VERIFICADO: 244 recetas / 1069 pasos también en el catálogo exportado actual. Pruebas de ciclo de imágenes, lectura sin generación, reutilización sin llamadas, cancelación sin guardados posteriores, conservación de imágenes de fuente, importación pendiente y worker. Compilación de producción correcta. Proveedor simulado en las pruebas de código; la cola real sí produce imágenes y objetos de almacenamiento.

OPERACIÓN REAL: se conserva toda imagen ready. Cola mesa-library-step-images acelerada a 15 segundos; se mantiene una única generación simultánea y el tope de 1100. Se verificaron dos fallos sin objeto guardado y se reencolaron una sola vez con registro de auditoría. La orden periódica permite un único reintento por paso fallido y un máximo global de 31 reintentos, incluido ese par, sin vaciar la biblioteca ni recrear imágenes listas. Cuando no hay pasos queued/processing no se envían peticiones al generador. El lote persiste al cerrar la app/chat. Finalización y revisión visual de todas las imágenes siguen pendientes; no afirmar que las 1069 están listas mientras haya cola.
