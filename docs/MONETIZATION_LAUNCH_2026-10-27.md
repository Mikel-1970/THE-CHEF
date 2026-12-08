# ¡A la mesa! — Propuesta de lanzamiento y monetización

Fecha de preparación: 27/10/2026. Baseline de partida: versión 56, commit 237440dbb760e7d47b799203229ededd1b4e6d4f. Candidata técnica: 1.0.0-rc3. Los precios y las cantidades de créditos siguientes son HIPÓTESIS COMERCIALES, no tarifas activadas ni costes medidos.

## Decisiones técnicas aplicadas

- Solo una identidad autenticada con un derecho de pago activo, periodo pagado vigente y créditos suficientes puede alcanzar un proveedor de IA. El campo beta/plan del perfil y la configuración local no autorizan IA.
- La prueba gratuita de siete días no incluye IA facturable. Permite descubrir recetas, biblioteca, elaboración, lista de compra e importación manual sin IA. Las demostraciones de IA pueden mostrarse con ejemplos ya generados, sin una llamada por visitante.
- Hasta aprobar y conectar el cobro, no se impone un cierre comercial al terminar la prueba. La biblioteca y las recetas guardadas siguen disponibles; los servicios de IA quedan bloqueados al no existir suscripciones pagadas. No se ha creado ninguna suscripción ficticia para el propietario ni para usuarios beta.
- No hay cobros, pasarela, tarjeta guardada, renovación automática ni cargos por exceder el saldo. Un botón de plan o una encuesta no activa una suscripción.
- La aplicación conserva recetas y datos existentes. No se retiran recetas del usuario por no pagar. La política definitiva de acceso a nuevas recetas tras la prueba se decide con el modelo comercial.

## Tres modelos comparados

| Modelo | Acceso inicial y después | Ventaja | Riesgo | Propuesta orientativa |
|---|---|---|---|---|
| A. Prueba de 7 días y suscripción | 7 días sin tarjeta y sin IA; después suscripción para las funciones premium. Recetas propias siempre consultables | Explica bien el producto y busca ingresos recurrentes | La prueba sin IA no enseña toda la personalización; usar demostraciones grabadas o precalculadas | Un único Plus a 8,90 €/mes con 80 créditos como hipótesis inicial |
| B. Biblioteca gratuita + Plus | Una parte de biblioteca y funciones básicas permanece gratis; Plus ofrece ampliación y créditos | Menos fricción, facilita recomendaciones y retorno | Puede convertir poco si la parte gratuita ya resuelve todo; evitar mantener costes por usuarios gratis | Plus orientativo a 8,90 €/mes; créditos por validar |
| C. Acceso básico + paquetes prepagados | Uso básico sin IA y compra explícita de un saldo de pago; sin renovación | Coste controlable y comprensible para uso ocasional | Ingresos menos predecibles y más fricción en recompras | Paquete orientativo de 4,90 €; saldo y caducidad pendientes de validar |

## Recomendación

Empezar con A y un único plan Plus, sin anualidad inicial y sin IA ilimitada. La simplicidad facilita entender qué convierte y qué cuesta. Mantener un acceso gratuito limitado como alternativa B para un segundo experimento si la conversión a los siete días resulta baja. No lanzar simultáneamente muchas modalidades.

Una suscripción Cocina sin IA, en torno a 4,90 €/mes, podría probarse después si la biblioteca y las herramientas demuestran valor de pago por sí mismas. No la priorizo: divide la oferta y puede dificultar explicar por qué pagar sin personalización. No hay estudios de disposición a pagar suficientes: actualmente solo existe una respuesta de encuesta.

Los importes son propuestas de precio al público para analizar, no un presupuesto financiero confirmado. Antes de fijarlos hay que confirmar su tratamiento fiscal, las comisiones del proveedor y el margen real. No presentar el número de créditos como definitivo hasta medir coste y uso.

## Qué significa la prueba de siete días

Día 0: registro con correo; indicar de forma visible que no se pide tarjeta, que la prueba no incluye IA y que no habrá cargos automáticos. Dar una tarea de primera utilidad: encontrar una receta y añadir ingredientes a la compra.

Días 1–3: facilitar el segundo uso, favoritos, recetas guardadas y una demostración precalculada de personalización. No enviar mensajes ni correos sin habilitar el canal y sus permisos; este documento no crea una campaña.

Días 4–6: presentar lo que ofrece Plus y el saldo incluido; evitar urgencia artificial. Mostrar el precio, la renovación y la cancelación antes de contratar.

Día 7: ofrecer contratación explícita. Si no contrata, conservar lectura/exportación de sus recetas y datos. El bloqueo de nuevas funciones premium y el catálogo gratuito concreto se activarán cuando el modelo y el cobro estén aprobados; no se ha cerrado la biblioteca beta mientras no existe una pasarela operativa.

No hay prueba de IA gratuita por usuario: entraría en conflicto con la regla de no consumir IA sin una versión pagada. Una alternativa futura sería una prueba de IA de pago, con importe y saldo pequeños, también verificados en servidor.

## Créditos y control de coste

El servidor ya utiliza pesos técnicos provisionales: propuesta 1; receta 3; revisión 3; búsqueda/recomendación IA 3; imagen 5; transcripción 1; análisis de foto 3. Importar el texto de un enlace no genera una llamada a IA ni consume créditos, pero requiere sesión.

Con esos pesos, propuesta + receta = 4 créditos; si el usuario solicita además una imagen, el conjunto suma 9. Una personalización compleja puede hacer más de una operación. El saldo de 80 créditos del plan orientativo es una hipótesis comercial: no equivale a 80 recetas ni a un consumo ilimitado.

Las imágenes no se generan por abrir una ficha, guardar, consultar una técnica ni exportar un PDF. Solo se usan imágenes ya existentes o se solicita explícitamente una nueva. Se han eliminado los reintentos automáticos del cliente ante un fallo ambiguo y se deduplican llamadas simultáneas iguales. El backend controla solicitud única, frecuencia y reserva de créditos.

Antes de cobrar se debe medir cada operación con datos reales: tokens de entrada/salida, tamaño y duración de audio, modelo, imágenes, reintentos internos, coste proveedor, latencia y tasa de fallo. Una operación puede tener un coste aunque falle; devolver créditos al cliente no elimina el gasto del proveedor. Las reservas cuyo cierre falle permanecen conservadoramente consumidas hasta reconciliación, no se reembolsan por tiempo sin comprobar.

Método reproducible para fijar el saldo:

1. Calcular ingreso neto por periodo tras impuestos aplicables, comisiones, infraestructura y soporte.
2. Fijar el presupuesto máximo de IA por suscripción y un margen de seguridad.
3. Medir coste medio y percentiles altos por operación; no usar solo una media de recetas cortas.
4. Ajustar pesos y saldo para que la combinación más costosa permitida siga dentro del presupuesto.
5. Lanzar con límites, sin sobreconsumo automático, y revisar cohortes. No vender «ilimitado».

## Pasarela y condiciones de activación

Propuesta técnica: una página de cobro alojada como Stripe Checkout, mediante un adaptador reemplazable. No se ha abierto una cuenta de Stripe, creado productos de pago ni vinculado ningún banco. La base de derechos de acceso está preparada, pero la pasarela y sus webhooks no están implementados ni activos.

La futura activación debe basarse en eventos firmados y verificados del proveedor y en un pago realmente confirmado. Volver desde una URL de éxito no basta para conceder acceso. Hay que contemplar pago fallido, periodo pagado, cancelación, devolución, disputa y eventos repetidos o fuera de orden. Una prueba de Stripe con estado trialing tampoco habilitará IA. Los secretos del proveedor nunca deben ir al navegador.

La integración deberá añadir y probar: checkout autenticado, asignación de usuario/cliente, lista cerrada de precios del servidor, webhook con firma, idempotencia y orden temporal, conciliación de saldo, renovación, cancelación, recibos y portal de gestión. Revisar información al consumidor y privacidad antes del cobro real con los responsables correspondientes.

## Cambios técnicos y alcance de verificación

- Backend: protección común en recipes-preview, recipes, chef-media y ambas variantes candidate. Las llamadas públicas sin sesión fueron comprobadas y devuelven 401 sin alcanzar al proveedor. El antiguo diagnóstico ya estaba desactivado.
- Base de datos: derechos pagados separados, créditos reservados de forma atómica, identificador único de petición, frecuencia limitada, cierre/reembolso idempotente. Ningún cliente puede editar derechos, reservar/finalizar créditos ni truncar tablas.
- Datos: cachés separadas por usuario, fotos de caché separadas, temporizador limpiado al cambiar de cuenta; no se escribe si falla la lectura inicial. Guardado con identidad fijada, revisión y detección de conflicto entre dispositivos, copia local de pendientes y reintento al reconectar.
- Encuesta: validación en servidor, un recibo por usuario, reenvío idempotente y sin ampliación de IA ni reinicio del contador.
- Recuperación: nueva pantalla de contraseña y manejo del evento de recuperación. Pendiente el recorrido completo de correo con una cuenta de prueba; no se han enviado correos ni cambiado contraseñas durante la revisión.
- Seguridad de dependencias: actualizaciones dirigidas; npm audit devuelve cero avisos conocidos para el árbol revisado. Esto no acredita ausencia de vulnerabilidades propias.
- Importación: eliminado el proxy público del worker; ruta autenticada y comprobación DNS de destinos, con fallo cerrado. Las pruebas de penetración, límites de egress y un análisis completo de DNS rebinding siguen pendientes.
- Nutrición: 214 entradas del catálogo; 174 cálculos reproducidos y 40 con nutrición explícitamente no disponible por falta de correspondencias verificadas. El control de completitud de recetas mantiene su ámbito previo de 194 recetas, excluyendo 20 fuentes editoriales. No se inventaron nuevos valores nutricionales.
- Validación: el checklist antiguo de búsquedas de texto se conserva como histórico. La validación actual usa pruebas de comportamiento del acceso pagado, almacenamiento y sincronización, además de tipos, recetas, nutrición y compilación.

Las pruebas de cuota y concurrencia de revisión en SQL se hicieron en una transacción con rollback, sin conservar derechos de pago de prueba. Se mantienen seis perfiles, seis estados y una respuesta de encuesta. Las pruebas con proveedor simulado no consumieron IA real.

## Pendientes que impiden declarar el producto listo para cobrar

1. Aprobar modelo y precio, y calibrar créditos con costes medidos.
2. Conectar e implementar la pasarela, webhooks y gestión de suscripción; probar en modo de pruebas antes del modo real.
3. Recorridos reales con dos cuentas: lectura/escritura, desconexión, conflicto, cierre y apertura en dos dispositivos. Las pruebas aisladas no sustituyen estos recorridos.
4. Completar recuperación por correo, móvil Safari/Android, voz, fotos, PDF y accesibilidad.
5. Probar carga controlada y restauración de copia de seguridad. Verificar protección de contraseñas filtradas en la configuración de Auth; el conector no ofrece aquí una acción para activarla.
6. Revisar calidad culinaria, restricciones/alérgenos y las 40 correspondencias nutricionales pendientes. No certificar seguridad alimentaria mediante un test de completitud.
7. Revisión final de textos comerciales, consentimiento, cancelación y documentación antes de vender.

## Fuentes técnicas primarias consultadas

- https://supabase.com/docs/guides/functions/auth
- https://docs.stripe.com/billing/subscriptions/webhooks
- https://docs.stripe.com/payments/checkout/build-subscriptions
- Changelog de Supabase descargado el 27/10/2026; cambios relevantes contrastados antes de aplicar la protección.
