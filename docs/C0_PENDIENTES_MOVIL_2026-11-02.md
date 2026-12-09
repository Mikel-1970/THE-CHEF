# Actualización 03/11/2026 · M01

La versión siguiente a v96 corrige el flujo de fidelidad multimedia; véase [M01-source-fidelity.md](M01-source-fidelity.md). Build, contratos con proveedor simulado, cancelación y duplicados comprobados. Nuevo endpoint desplegado y rechazo real sin sesión comprobado (401 AUTH_REQUIRED). Pendiente una nueva generación real del vídeo sin correcciones del usuario. M01 y C0 siguen abiertos. Se mantienen los otros 17 casos cerrados según el registro conciliado de v96 (8 aceptados, 8 confirmados por el usuario y A01 verificado técnicamente).

## Registro histórico

# C0 · Pendientes físicos conciliados · 02/11/2026

Publicación comprobada: v85, commit 15bb5df973a6a7553b959852ed92fd986d111732. C0 NO COMPLETADA. Este documento actualiza el listado manual; no modifica la aplicación ni traslada evidencias históricas a v85.

## Última tanda manual cerrada por el usuario

Evidencia aportada en iPhone sobre v85; no se traslada automáticamente a una versión posterior.

| Caso | Estado | Evidencia |
|---|---|---|
| Tipo Postres + Cocina Española y restablecer | VERIFICADO | Confirmación 👍🏼 del usuario. |
| Temporizador con cero minutos y segundos | VERIFICADO | Confirmación 👍🏼: no arranca. |
| Segundo temporizador | VERIFICADO | Captura D58B5510: primer reloj 01:15, nuevo 40:00 deshabilitado y aviso de temporizador activo. |
| Compartir la app | VERIFICADO (dirección); FALLO (texto) | Captura 7C526887: dirección pública correcta; aviso obsoleto de preview privada. Texto corregido en candidata siguiente. No se confirma envío. |
| Micrófono denegado | VERIFICADO | «Sí, pidió permiso y lo denegué y pude seguir escribiendo». |

No quedan pruebas de esta tanda que pedir ahora. Las pruebas siguientes conservan sus condiciones; no se da por completada C0.

## Pruebas condicionadas

Los cambios de sesión, recargas, cierres y sincronización requieren respaldo y confirmación de integridad. Los medios y OCR requieren sus correcciones.

| Orden | Prueba | Condición / alcance | Referencia |
|---|---|---|---|
| 5 | Alta y recuperación de cuenta | Corregir pantalla posterior al alta y enlace localhost antes de repetir confirmación/recuperación. | C01–C02 |
| 6 | Preferencias persistentes | Nombre, avatar, idioma y raciones tras reabrir cuenta de prueba. | D01 |
| 7 | Datos después de cerrar sesión | Receta, favorito, compra, cantidades y clasificación tras guardado confirmado. Incluye acceso privado tras salir. | D02 / C02 |
| 8 | Sincronización entre dispositivos | Segundo equipo, fotos y un cambio controlado; sin ediciones simultáneas. | D03 |
| 9 | Separación entre cuentas | Datos de A no aparecen en B y al volver A sigue intacta. | D04 |
| 10 | PWA: cierre y actualización | Cerrar/reabrir y actualizar una versión identificada conservando datos. No reinstalar ni borrar cachés. | E02–E03 |
| 11 | Recarga en Safari | Paso, raciones y tiempo restante después de una recarga controlada. La PWA no ofrece recargar. | B04 |
| 12 | Foto del resultado | Evaluación visual, guardado/reapertura y foto en PDF/segundo equipo. | F05 |
| 13 | Incorporación de foto, vídeo o enlace | Ficha completa con imagen lista; reutilizar foto/fotograma de origen antes de generar otra. Vídeo hablado: comprobar audio. | F03–F04 / G04 |
| 14 | Importación y duplicados | Fidelidad OCR; añadir/sustituir con respaldo; descartar dejando formulario vacío. Lectura PDF/selector ya comprobados. | G03 |
| 15 | Red y servicios | Un corte real, recuperación del trabajo y reintento sin duplicados ni generación completa repetida. | F06 |

## Fallos, dependencias y decisiones

| Asunto | Estado | Acción |
|---|---|---|
| Zoom en cuatro paneles | FALLO | Ingredientes, Mise en place, Recomendaciones y Puntos críticos. Repetir solo tras corregir. |
| Alarmas con otra app y pantalla bloqueada | FALLO | Avisan al regresar/desbloquear. Corregir antes de repetir; después revisar notificaciones/silencio. |
| Registro y retorno del correo | FALLO | Pantalla de alta y enlace localhost. No pedir más registros mientras siga igual. |
| Guardado y conflictos de sincronización | BLOQUEADO | Comparar copias y respaldar antes de pruebas de persistencia, cuentas o dispositivos. |
| Propuestas IA de la petición de ensalada | PENDIENTE | El fallo inicial y el éxito con fideuá deben reproducirse técnicamente en la versión actual; no atribuirlo al prefijo sin evidencia. |
| Imágenes de importación y OCR | PENDIENTE | Implementar prioridad de fuente y verificar fidelidad del lector antes de repetir sus flujos finales. |
| Mejora estética del PDF | APLAZADO | Usuario acepta dejarla por ahora; no abrir otra iteración estética. |
| Encuesta y resultados | DESCARTADO | Fuera del recorrido manual por decisión del usuario. |

## Últimos resultados físicos

- v85: usuario confirma que la generación y menú PDF funcionan; estética aceptada provisionalmente y APLAZADA.
- v85: Acelgas a dos raciones y cantidades PDF coincidentes confirmadas por el usuario.
- v85: edición horizontal desde icono confirmada. La barra Describe los cambios pertenece a la vista previa de ChatGPT.
- v85: Volver desde Técnicas con teclado abierto funciona en una pulsación.
- v85: bloqueo automático del teléfono esperado; al desbloquear conserva estado. VERIFICADO sin incidencia. Se revoca la clasificación inicial incorrecta de FALLO por bloqueo. Esto no resuelve las alarmas que solo suenan al regresar/desbloquear.
- v83: compartir/cancelar, guardar/reabrir y zoom del PDF ya comprobados; se conservan como evidencia de esa versión, sin exigir repetirlos automáticamente.
- v79: escritura fluida en biblioteca confirmada después de corregir. v80: apertura de correo al administrador y cancelaciones de cámara/selector confirmadas.

## Dispositivos e intervenciones

- Segundo equipo para sincronización; dos cuentas aisladas para separación; correo propio para confirmación/recuperación cuando esté corregida.
- Android y tablet físicos pendientes si hay equipo disponible. No se requiere adquirir dispositivos.
- No reinstalar, borrar cachés, vaciar la lista real ni sobrescribir conflictos para pasar una prueba.
- Encuesta/resultados fuera del recorrido por decisión del usuario.

## Documentos actuales

- Protocolo: https://chatgpt.com/library?file_id=libfile_ee2cead19ff881918f0239194cebb704&account_id=personal
- Informe: https://chatgpt.com/library?file_id=libfile_90bf46d3a6908191877fd57a99158cde&account_id=personal

## Correcciones posteriores a la tanda · candidata v86

- Conflictos: ambas copias completas se respaldan y se comparan por campos; elegir local o nube es explícito. Si cambia otra vez la revisión remota, se exige revisar la comparación actualizada. Si falla el respaldo, no se reemplaza.
- Se conserva la revisión de origen de la copia local pendiente; no se etiqueta con una revisión remota que no haya guardado esa copia.
- Se conservan en pendiente las ediciones hechas mientras hay conflicto. Se bloquean envíos durante la lectura de la cuenta. Un error de almacenamiento ya no deja el indicador interno de guardado ocupado permanentemente.
- Un almacén de destino corrupto se valida antes de limpiar la cuenta anterior.
- Zoom: `pan-y pinch-zoom` en los paneles de receta y la entrada de inicio. Verificado valor CSS en Chromium; pellizco real de iPhone PENDIENTE.
- Alta sin sesión: vuelve al acceso, limpia las dos contraseñas y mantiene el aviso de confirmar correo. Prueba de componente con servicio simulado VERIFICADA; correo real/URL de retorno PENDIENTE de configuración y prueba del proveedor.
- Compartir la app: retirado el aviso obsoleto de preview privada; se conserva la dirección.
- Verificación automatizada: conflictos PT409/40001, caída de lectura, recuperación local/nube, revisión remota cambiante, respaldo sin espacio, separación por cuenta y registro. Navegador: comparación y botones con datos ficticios; no constituye una prueba de sincronización real entre dos dispositivos.
- Fotografías: el respaldo JSON avisa que no incluye los archivos almacenados aparte. No se declara asegurada todavía la sincronización de fotografías.
- Alarmas: la PWA actual no tiene suscripciones Push ni planificador de avisos del servidor; el service worker se retira. El temporizador JavaScript local no resuelve por sí solo la suspensión de iOS. Pendiente implementar y comprobar una vía de notificación compatible, sin prometer sonido en segundo plano.

Referencias técnicas consultadas: https://supabase.com/docs/guides/auth/redirect-urls ; https://webkit.org/blog/13878/ ; https://bugs.webkit.org/show_bug.cgi?id=252415 . No se han cambiado cuentas ni configuraciones remotas de Auth.


## 03/11/2026 · C0: imágenes originales, revisión OCR y avisos Push · candidata v87

Estado: correcciones implementadas; C0 continúa PARCIAL. Esta actualización prevalece sobre los estados antiguos de los mismos casos.

Evidencia aportada por el usuario sobre v86:
- Zoom y desplazamiento en Ingredientes, Mise en place, Recomendaciones y Puntos críticos: CORREGIDOS Y VERIFICADOS en iPhone.
- Texto de compartir y regreso al acceso tras alta: CORREGIDOS Y VERIFICADOS.
- Site URL y Redirect URL de Supabase cambiadas por el usuario a la dirección publicada. Retorno del correo de recuperación: VERIFICADO. El usuario aclaró que no cambió la contraseña: cambio efectivo, rechazo de contraseña antigua y confirmación de registro con correo nuevo siguen PENDIENTES. No solicitar correos repetidos: hubo rate limit.
- Persistencia básica de compra/marcado/favorito/avatar/raciones/nombre: VERIFICADA. Sin repetir variantes por petición del usuario.
- Compra sincronizada en ambos sentidos y separación/retorno entre cuentas: VERIFICADOS por el usuario (producto Prueba, 12 unidades, comprado). No extrapolar esta evidencia a fotografías.
- Idiomas APLAZADOS por el usuario. Estética PDF APLAZADA. Bloqueo automático normal SIN INCIDENCIA.

Correcciones de esta entrega:
- Foto aportada, imagen estructurada u og:image del enlace y fotograma de vídeo se conservan como fuente. Recuperación remota autenticada, HTTPS, DNS público, redirecciones verificadas, raster JPEG/PNG/WebP y límite de 8 MB. Decodificación y guardado comprobados antes de incorporar receta. Si falla una fuente existente, no se genera una imagen IA de pago ni se guarda una receta incompleta; reintento de imagen conserva receta.
- OCR de fotografía o PDF escaneado muestra el texto editable antes de generar. El usuario revisa cantidades/unidades. Prueba automatizada corrige sal 48 g a 4 g y comprueba el envío corregido y vaciado del formulario. No se declara fidelidad física de cualquier OCR.
- Avisos Push opt-in mediante service worker y timer-push: identidad validada con Auth para configurar/programar; dispatch con nonce aleatorio por trabajo; cancelación con secreto aleatorio cuyo hash se guarda; tablas RLS sin acceso de anon/authenticated; clave VAPID privada solo servidor. Un temporizador por cuenta/dispositivo; pausa, reinicio, cierre y cambio de cuenta cancelan. Reintentos de envío limitados a tres y expiración de dos minutos.
- Migración cooking_timer_push aplicada y funciones timer-push/source-image desplegadas ACTIVE v1. Planificador cron cada cinco segundos con última ejecución succeeded. Comprobación remota sin identidad: ambos servicios rechazan con 401. No se han modificado recetas, listas de compra ni cuentas existentes.

Verificación: npm run validate PASS (regresión, nutrición: 174 reproducidas/40 no disponibles, integridad de 194 recetas, TypeScript y build). Pruebas nuevas: imagen original/sin fallback de pago, revisión OCR, JWT/propietario, endpoints Push permitidos, deadline, entrega única concurrente, cancelación y carrera pausa/programación. Navegador: metadatos reales de imagen y arranque del reloj sin permiso muestran el aviso correcto. La ejecución de cron sin trabajos no acredita una notificación entregada.

Pruebas físicas pendientes, una por una:
1. Desde icono iPhone: abrir temporizador, activar avisos fuera de la app, conceder permiso; comprobar mensaje de activación. Luego iniciar 30 segundos, esperar aviso programado y bloquear pantalla. Verificar llegada; sonido depende de ajustes, concentración y conectividad. No prometer alarma nativa exacta ni sonido garantizado.
2. Pausar/cancelar un aviso programado y comprobar que no llega un aviso antiguo.
3. Importar enlace/foto/vídeo con imagen disponible y comprobar que corresponde a la fuente; revisar cantidades OCR antes de guardar. Sin sobrescribir recetas reales.
4. Cambiar contraseña de cuenta de prueba y confirmar un registro nuevo cuando el proveedor permita enviar correos, sin repetir solicitudes.

Persistencia de fotografías entre dispositivos, red interrumpida, actualización PWA, foto de resultado y pruebas Android/tablet siguen pendientes según sus condiciones; no se cierran por estas pruebas.

Documentación técnica consultada: https://supabase.com/docs/guides/database/extensions/pg_net ; https://supabase.com/docs/guides/functions/auth-headers ; changelog actual revisado (TLS antiguo y actualización Postgres no requieren cambiar estos flujos).


## 03/11/2026 · v88 · Retirada de avisos fuera de la app

DECISIÓN explícita de Míkel: el temporizador se usa mientras se utiliza la app; activar avisos fuera de ella no aporta utilidad y crea fricción. Se retiran botón, mensajes, petición de permiso, programación Push y notificaciones del service worker. Se conserva cuenta, pausa, reinicio, reloj flotante y alarma local. La prueba de avisos en segundo plano/bloqueo queda RETIRADA DEL ALCANCE de C0; no es un fallo pendiente ni un requisito de cierre. Los restantes pendientes de importación y cuentas se mantienen.

Planificador remoto desactivado y trabajos pendientes cancelados sin borrar registros. Endpoint retirado con respuesta 410 para que clientes antiguos no programen avisos nuevos. C0 continúa PARCIAL por los demás casos.


## 03/11/2026 · v89 · Importación directa y decisión solo ante coincidencias

DECISIÓN explícita del usuario: todas las importaciones (enlace, texto, documento, PDF escaneado o fotografía de texto) se incorporan directamente sin revisión ni edición obligatoria. Se retira la pausa de revisión OCR; su prueba queda RETIRADA DEL ALCANCE. Ante recetas repetidas o parecidas se muestra la lista y se permite sustituir una concreta, conservar ambas o descartar la nueva. El texto de la fuente queda solo como consulta opcional plegada; el formulario no se muestra durante esa decisión. Se conserva el respaldo y el guardado de la nueva antes de retirar la anterior; no se modifican recetas ya guardadas.

Evidencia aportada: imagen original HelloFresh de los baos visible y conservada al reabrir (captura 641CB5D5 y confirmación). Cantidades fuente: 250 g cerdo/6 panes para 2 raciones, 500 g/12 para 4; fidelidad en la ficha importada PENDIENTE, no confirmada por captura de la fuente. Corrección de texto OCR no se acredita: el usuario aclara que usó enlace y rechaza ese paso obligatorio.


## 03/11/2026 · v90 · Checklist de coincidencias y papelera individual

DECISIÓN: la coincidencia se resuelve con casillas de la nueva y las guardadas, inicialmente marcadas para conservar ambas. Al conservar selección, las anteriores desmarcadas se respaldan y pasan a papelera solo después de guardar la nueva. Desmarcar nueva descarta importación y preserva biblioteca. Sin editor ni confirmación adicional de sustitución. Se admite sustituir varias coincidencias con respaldo individual.

Papelera en Mis recetas: listado con casillas, restaurar seleccionadas, eliminar definitivamente seleccionadas y confirmación explícita con títulos. Se retira recuperar todas directamente. Restaurar incluye recetas previamente sustituidas aunque ya no estuvieran guardadas/favoritas. El borrado definitivo solo acepta IDs en papelera, retira su contenido de catálogos y respaldos de sustitución activos y conserva marcadores por cuenta para impedir recuperación en la biblioteca; esos marcadores forman parte del estado sincronizado. No elimina el catálogo compartido de otros usuarios ni sus recetas. Los respaldos históricos de sincronización/infraestructura y archivos de caché no constituyen la papelera; esto no es una purga de todos los respaldos técnicos.

Verificación: prueba de checklist conservar ambas/solo anterior/sustituir una o varias; regresión de fallo de imagen mantiene anteriores; papelera limita borrado a entradas retiradas, conserva receta no seleccionada y mantiene marcadores tras roundtrip de estado y cambio de cuenta (servicio simulado). Confirmación y flujo físico en iPhone PENDIENTES. No se borraron recetas reales durante desarrollo. C0 permanece PARCIAL.


## 03/11/2026 · Aceptación y coherencia visual de papelera

C01, I01, D01, R01, E01, B01, X01 y X02: VERIFICADA por aceptación expresa del usuario, sin nueva ejecución. C02, I02 e I03: VERIFICADAS por confirmación del usuario en el chat. I04 sigue pendiente de resultado; la captura del enlace Papelera no demuestra una sustitución correcta. Quedan I04, I05, P01, P02, M01, M02 y A01.

Cambio visual solicitado: acceso a papelera mediante icono con nombre accesible, estado abierto y contador si contiene recetas. Paneles de papelera y coincidencias con tipografía, superficies, bordes y botones del diseño existente. No cambia la lógica de guardado, sustitución, restauración ni borrado.


## 03/11/2026 · Retirar aviso posterior al borrado

Se elimina el mensaje «Se ha quitado…» y el botón Deshacer tras mover una receta a papelera, por petición del usuario. Se conserva la confirmación previa, el respaldo, el acceso mediante icono y la restauración desde la papelera. I04 e I05 verificadas por confirmación del usuario; P01 sigue pendiente, sin deducir su resultado de la captura del aviso.


## 03/11/2026 · M01: bloqueo en vídeo y cancelación

APORTADO: avatar girando más de 10 minutos; el usuario tuvo que forzar el cierre de la aplicación. M01 FALLO, pendiente repetir el vídeo real después de la corrección. P01 y P02 VERIFICADAS por confirmación del usuario; M02 y A01 pendientes. No se acredita si el intento produjo una receta.

VERIFICADO EN CÓDIGO: evaluación visual y transcripción carecían de límite de espera; Promise.allSettled esperaba ambas; la pantalla de análisis no ofrecía cancelar. Los registros del Worker no devuelven errores para esta consulta; no permiten atribuir el intento a una fase concreta.

CORRECCIÓN: análisis cancelable conservando el archivo en la pantalla; cierre automático por plazo global de tres minutos; límites de un minuto para llamadas de medios y 30 segundos para decodificar audio; cancelación propagada a peticiones y lectura de fotogramas; resultados tardíos descartados; limpiar recursos al salir; no compartir una petición cancelable con otro intento. Sin reintentos automáticos ni modificaciones de recetas reales. Pruebas de plazos, cancelación, resultados tardíos y límites de archivos; compilación antes de publicar. El recorrido real de vídeo en iOS sigue pendiente.


## 03/11/2026 · Cancelación en ambas fases de Foto/Vídeo Receta

APORTADO: el usuario confirma que el análisis del vídeo y la generación de la receta funcionaron correctamente. Detecta que faltaba cancelar durante la generación. Se conserva esa evidencia positiva y no se da por probada la cancelación física en iOS.

CORRECCIÓN: botón «Cancelar generación» junto al ya disponible «Cancelar análisis», manteniendo estilos. La señal se propaga a la petición de generación. Se conserva la fuente y, si ya se generó el texto, la receta pendiente para reintentar solo la imagen. El guardado y la navegación se bloquean tras cancelar incluso si un proveedor entrega tarde. Incluye generación desde enlaces, decisiones de coincidencias y reintento de imagen. No se afirma cancelar procesos que ya se ejecuten en el proveedor.

VALIDACIÓN: pruebas de cancelación, respuesta tardía sin guardar/navegar, nuevo intento y cancelación en preparación de imagen con reintento solo de imagen. Compilación antes de publicar. M02 (foto del resultado) y A01 (ensalada) siguen pendientes.


## 03/11/2026 · M02: elegir foto original o resultado

APORTADO: el usuario observa que al regresar se conserva la foto original y solicita poder sustituirla por la subida. No se da por confirmada la evaluación ni el PDF por esa observación.

IMPLEMENTACIÓN: selector «Foto original / Mi foto» al final del cocinado y en la ficha, visible cuando existe una foto de resultado guardada. La elección conserva ambas fotos y se aplica a ficha, miniatura y PDF; cambiarla invalida el PDF preparado. La comparación del cocinado mantiene siempre la referencia original. Preferencia persistida y aislada por cuenta en el navegador, con restauración de la original si falta el archivo de resultado. El almacenamiento de fotos entre dispositivos sigue fuera de esta corrección.

VALIDACIÓN: resolución de imagen y miniatura, conservación de ambas, retorno a original, separación de cuentas, fallo de almacenamiento y ausencia de resultado. Regresión de preparación PDF y compilación. Verificación física de M02 en la publicación pendiente; fidelidad del vídeo M01 y búsqueda A01 siguen abiertas.


## 03/11/2026 · A01: reproducción de la búsqueda de ensalada

Petición recuperada del intercambio original: «PRUEBA MÓVIL C0: ensalada para tres personas.» No se han recuperado todas las opciones ni el mensaje exacto del fallo histórico.

REPRODUCIDO con el código de v95: desireFoodText devuelve «prueba movil c0 ensalada», mainProduct queda «prueba» y el filtro rechaza una propuesta correcta de ensalada. Esto demuestra un defecto actual compatible con el fallo original; no acredita que fuera su única causa histórica.

CORRECCIÓN ACOTADA: se excluye solo la etiqueta explícita inicial PRUEBA [MÓVIL] C<n>: de la interpretación culinaria y se repara mainProduct heredado de esa etiqueta. Se conservan texto original visible, tres raciones, ingredientes y restricciones; las consultas culinarias ordinarias, títulos con dos puntos y términos desconocidos no se descartan.

VERIFICADO con pruebas locales: petición literal y controles sin etiqueta, ensalada aceptada, fideuá ajena rechazada, restricciones conservadas, reparación de petición anterior sin mutarla, catálogo y ruta IA simulada con una sola llamada. No se ha invocado el proveedor real ni consumido generación IA para estas pruebas. M02 VERIFICADA por el usuario tras elegir foto. M01 fidelidad del vídeo sigue FALLO pendiente de corrección; cancelaciones de análisis y generación VERIFICADAS por el usuario.

## 03/11/2026 · Incidencia de carga de cuenta tras v97

APORTADO: captura de iPhone a las 10:37, aviso de carga fallida y «Cargando tus datos de forma segura…» simultáneos. VERIFICADO en registros: renovación de sesión, ensure_user_profile y lectura de user_states respondieron 200 a las 10:37. Estado remoto consultado sin modificar: revisión 288, objeto con 23 recetas externas y 23 fichas guardadas; estructura de campos y lista de compra coherentes.

HIPÓTESIS: fallo posterior en la copia pendiente, respaldo de conflicto o escritura de caché local. No se ha inspeccionado el almacenamiento del móvil ni confirmado cuál de esos pasos falló en él. Se reproduce técnicamente la combinación de error genérico y carga permanente cuando falla el respaldo local.

CORRECCIÓN: respaldo completo e inmutable con alternativa en Cache Storage cuando falla localStorage, lectura de comprobación y máximo de 12 segundos. Una comprobación fallida sigue impidiendo reemplazar datos. La comparación y exportación permanecen disponibles tras un fallo de respaldo; la descarga no necesita escribir otra copia en localStorage y conserva la copia pendiente exacta, no una caché anterior. La elección de versiones sigue bloqueada hasta completar la preparación. Los errores distinguen lectura, copia pendiente, respaldo y caché; tras un fallo ya no se muestra una carga permanente.

VERIFICADO: nueve escenarios de sincronización, reserva de ambas copias, bloqueo sin lectura válida, conflicto y resolución, cambio concurrente en nube, fallo de respaldo, exportación exacta y rechazo de resolución con carga incompleta; respaldo alternativo, aislamiento por cuenta, lectura dañada y disco lleno; aislamiento A/B y compilación de producción. Pendiente comprobar el acceso en el iPhone del usuario. M01 sigue pendiente; no se declara superada la fidelidad del vídeo.


## 03/11/2026 · M01 · criterio de fidelidad y mensaje de fallo
La captura del usuario muestra extracción correcta (cherry, albahaca, ricotta, parmesano, asado y triturado), seguida de falso bloqueo por cantidades/tiempos/temperaturas estimados y ayudas culinarias. Se unifica el contrato generador/revisor: el aviso general en descripción basta para usar parámetros operativos estimados; no se exigen campos de procedencia que el esquema no admite. Se mantienen bloqueos por cambios sustanciales de ingredientes, técnica, orden, datos explícitos o seguridad. Se admite ayuda culinaria razonable sin atribuirla al vídeo. Error final breve, sin volcar el informe técnico. Pruebas de contratos simulados no acreditan calidad real del proveedor. M01 sigue pendiente de repetir el vídeo real sin intervención manual. No se cambian recetas guardadas.
