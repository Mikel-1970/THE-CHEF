# Privacidad y condiciones de nuevas altas

Fecha de revisión: **4 de diciembre de 2026 (Europe/Madrid)**. Base: fuente publicada v117, commit `7a5a306657ce70a9960ed631e2c3e131b8ab7f49`, y mapa de datos de la auditoría REVAPP. Este documento prepara decisiones y su implementación; no afirma que las propuestas estén adoptadas ni que se hayan desplegado.

## 1. Resultado de esta preparación

La página pública explica los tratamientos observados sin atribuir la aplicación a una sociedad o persona que no se haya confirmado. `privacyConfig` permanece en `draft`. La identidad del responsable, el correo de derechos, las bases por finalidad, la conservación y las garantías todavía requieren información real y aprobación. No se asigna a VollDium S.L. la responsabilidad de ¡A la mesa! por el hecho de que su titular participe en esa empresa.

La autorización del aviso y la apertura del registro son decisiones independientes. `isPrivacyNoticeApproved()` valida los campos esenciales; `isRegistrationOpen()` exige además apertura expresa, condiciones aprobadas/versionadas y una fecha de comprobación de la política del servidor. NIF y domicilio se muestran cuando constan, pero no son una condición universal del artículo 13 del RGPD. Deben completarse en el aviso legal cuando resulten exigibles al prestador conforme a su actividad.

La edad mínima de producto es **16 años**, decisión ya acordada para este proyecto. No se presenta como edad universal de consentimiento del RGPD ni como una comprobación de identidad ya implantada.

**Límite técnico:** cerrar el formulario no bloquea por sí solo peticiones directas a Supabase Auth. La comprobación y, en su caso, modificación de `disable_signup` corresponden al cierre del servidor; no deben darse por hechas a partir de este documento. Mantener el inicio de sesión y la recuperación para cuentas existentes. No crear una lista de espera que recoja correos mientras falte la información esencial.

## 2. Qué está contrastado en el código

| Tratamiento | Evidencia de fuente | Alcance que se puede comunicar |
|---|---|---|
| Acceso y perfil | `src/pages/AccessPage.tsx`, `src/services/supabaseClient.ts` | Supabase Auth recibe correo y contraseña; el perfil usa nombre visible y avatar. Un correo de administrador encontrado en el código no identifica por sí mismo al responsable legal. |
| Cocina sincronizada | `src/services/userStateSync.ts`, `src/services/storage.ts` | Recetas, favoritos, historial, ajustes, compra y búsqueda se vinculan a la cuenta. La contraseña no forma parte del estado de cocina guardado. |
| Preferencias | `src/components/CookingOptions.tsx` | Exclusiones seleccionables y texto libre, opcionales. Su contenido puede revelar salud; no todas las preferencias culinarias lo hacen. |
| IA, fotos y dictado | `src/services/aiProposalGateway.ts`, `src/services/importSourceGateway.ts`, `src/services/mediaGateway.ts` | Los flujos remiten texto, imágenes o audio al servicio correspondiente. El mapa auditado identifica OpenAI; el dictado devuelve texto al formulario. |
| Encuesta | `src/services/userStateSync.ts`, `src/pages/BetaSurveyPage.tsx` | Respuestas vinculadas a la cuenta; el panel de administración puede reunir nombre, correo y respuestas. No describir la encuesta como anónima ni prometer premios de documentos antiguos. |
| Copias del navegador | `src/components/DeviceDataRemoval.tsx`, `src/services/deviceDataCleanup.ts`, `src/services/accountStorage.ts` | Preparación de copia local y limpieza por cuenta con salida de sesión. No equivale a exportación integral del servidor, borrado remoto o eliminación de archivos que el usuario haya descargado. |
| Alojamiento | Publicación Sites confirmada para `the-chef-piloto.mikel1970.chatgpt.site` | Puede identificarse Sites de OpenAI. No atribuir al titular contratos directos con subproveedores de infraestructura sin evidencia. |

Los datos de filas privadas no se han consultado para redactar el aviso. La auditoría de v117 constató `store:false` en las rutas de Responses desplegadas. Eso no demuestra retención cero, ausencia de registros de seguridad, ausencia de transferencias ni una configuración contractual concreta.

## 3. La única identificación que no se puede deducir

Confirmar **quién es el responsable de esta aplicación** —nombre legal de la persona o razón social— y **qué correo operativo de privacidad se autoriza a publicar**. Si opera una entidad o la actividad requiere aviso legal, completar sus datos identificativos exigibles, incluido NIF/domicilio cuando proceda. No publicar el correo de otro proyecto ni inferir esta respuesta de la marca.

El resto debe presentarse al titular como la propuesta concreta siguiente y contrastarse primero con las cuentas y documentos disponibles. No pedirle que invente una base jurídica, recuerde un plazo de proveedor o firme por separado contratos que ya puedan estar incorporados al servicio.

## 4. Propuesta de finalidad y base, pendiente de adopción

| Finalidad | Propuesta | Condición antes de publicarla |
|---|---|---|
| Crear y mantener la cuenta; guardar y sincronizar la cocina solicitada | Ejecución del servicio acordado, artículo 6.1.b RGPD, para los datos objetivamente necesarios. | Describir el servicio y sus condiciones reales. El nombre visible no necesita ser el nombre legal; evitar datos de perfil innecesarios. No extender esta base a cualquier uso futuro. |
| Atender una función IA, una importación o un dictado que el usuario solicita | Artículo 6.1.b para el contenido necesario a esa función del servicio. | Explicar antes del uso qué se remite a OpenAI y permitir prescindir de la función. El permiso de micrófono no sustituye la base jurídica. Resolver por separado los datos que revelen salud. |
| Gestionar cuotas acordadas y disponibilidad | Artículo 6.1.b cuando el contador sea necesario para prestar el acceso contratado. | Mantener solo identificadores, cantidades y periodos necesarios. No justificar con ello conservación indefinida de cada petición. |
| Seguridad, investigación de abuso e incidencias | Interés legítimo del artículo 6.1.f, si la ponderación documentada lo sostiene; concretar interés y alcance. | Documentar necesidad, impacto y salvaguardas. No escribir «interés legítimo» como justificación automática para todo registro. |
| Encuesta opcional de mejora | Propuesta: consentimiento específico del artículo 6.1.a para analizar las respuestas identificadas. | Informar junto a «Enviar encuesta», acreditar la acción y permitir retirar el consentimiento. No condicionar la cuenta o su servicio esencial a responder. Una casilla genérica de privacidad no sirve para este fin. Si se adopta otra base, justificarla por separado antes de publicar. |
| Atender solicitudes de derechos | Cumplimiento de obligaciones del RGPD, artículo 6.1.c, respecto de la gestión necesaria de la solicitud. | Canal atendido, verificación proporcionada y registro de actuación. No pedir documentos de identidad de forma automática. |
| Personalización que revele salud | Artículo 6 y una excepción aplicable del artículo 9.2. Para una función culinaria opcional sin otra excepción acreditada, propuesta: consentimiento explícito para esa finalidad. | No usar el contrato ni el permiso de micrófono como excepción al artículo 9. Implementar elección, prueba y retirada antes de activar ese tratamiento. |

No se proponen publicidad, venta de datos, cesiones para marketing ni entrenamiento de modelos: no deben incorporarse como finalidades por mera previsión. Si se desean después, requieren su propia decisión, base e información previa.

## 5. Propuesta de conservación revisable

Esta tabla es un **diseño operativo por aprobar**, no una descripción de purgas existentes. Los valores de 30 y 180 días son propuestas de gestión; no son periodos generales impuestos por el RGPD ni plazos verificados de estas cuentas.

| Categoría | Propuesta que puede aprobarse | Qué falta verificar o implantar |
|---|---|---|
| Cuenta, perfil y contenido de cocina | Mientras se preste el servicio y el usuario mantenga la cuenta. Iniciar la supresión cuando solicite la baja o termine la relación; objetivo operativo propuesto: completar el borrado de sistemas activos en 30 días tras una solicitud válida, salvo motivo concreto comunicado. | Procedimiento por usuario sobre Auth, tablas y fotografías; comprobar dependencias, recuperación y efectos de sincronización. No existe aquí una nueva función de borrado remoto ni una caducidad automática. El mes del artículo 12 es un plazo de respuesta, no una regla universal que autorice conservar cualquier dato durante 30 días. |
| Preferencias que revelen salud | Mientras esté activa la función y se mantenga el consentimiento; dejar de utilizarlas al retirarlo y tramitar su supresión, salvo conservación excepcional con fundamento propio. | Registro de consentimiento, retirada y alcance sobre estado, fotos, historial, copias y peticiones futuras. No interpretar preferencias antiguas como consentimiento. |
| Respuestas identificadas de encuesta | Propuesta: 180 días desde el envío o hasta retirar el consentimiento, si antes; después, suprimirlas o conservar únicamente resultados efectivamente anónimos. | Programar/verificar la purga; no llamar anonimización a reemplazar el correo por un identificador recuperable. La encuesta actual no aplica por sí sola este plazo. |
| Registros técnicos detallados | Propuesta: 30 días para operación ordinaria; separar incidencias abiertas y conservar solo la evidencia necesaria durante su gestión y el periodo justificable de reclamación. | Inventario de logs reales y acceso, configuración de expiración y tratamiento de incidentes. Un límite de número de eventos no es un plazo temporal. |
| Contadores de cuota | Mantener el contador durante el periodo de cuota y lo necesario para gestionar la cuenta; separar estadísticas agregadas del detalle identificable. | Confirmar periodos de uso, conciliación y reinicio; no borrar datos que el control de cuota aún necesite. |
| Peticiones y respuestas de IA | Publicar la política realmente aplicable a los endpoints y a la organización/proyecto del proveedor. | Contrastar contrato y opciones de cuenta. `store:false` no autoriza a publicar «no guardamos nada»; no asignar el plazo de un endpoint a todos los demás. |
| Copias de seguridad de proveedor | Publicar la ventana real del plan y el tratamiento de datos suprimidos al restaurar copias. | Confirmar DB, objetos de Storage, logs y posibles exportaciones. No se propone aquí un número sin esa evidencia. |
| Copias locales | Describir su conservación hasta la limpieza desde la app o por el navegador; explicar que iniciar sesión de nuevo puede recuperar los datos que sigan en la nube. | Mantener el procedimiento de limpieza por cuenta y distinguir copias descargadas bajo control del usuario. |
| Solicitudes y prueba de cumplimiento | Conservar únicamente lo necesario para gestionar la petición y acreditar la respuesta durante el periodo de responsabilidad que se identifique. | Determinar el fundamento y plazo aplicables a esa evidencia; no usar una reserva genérica para conservar toda la cuenta. |

No anunciar borrado automático, restauración integral ni exportación completa del servidor mientras no estén implementados y comprobados. Pueden existir procedimientos manuales válidos: han de estar definidos y poder ejecutarse en plazo.

## 6. Proveedores: verificaciones mínimas

Los DPA públicos de OpenAI y Supabase se incorporan a sus respectivos acuerdos. No se exige una firma separada de forma universal. Antes de describirlos como aplicables a esta app, identificar al cliente que contrata, el acuerdo efectivo y su relación con el responsable.

1. **Supabase:** confirmar región y plan reales, ventanas de copias/logs, tratamiento de objetos Storage, Edge Functions y distribución de archivos. Una base en una región europea no excluye otros accesos o tratamientos. Su DPA contempla supresión tras eliminar el proyecto/cuenta contractual; ese supuesto no es la baja de un usuario de ¡A la mesa!.
2. **OpenAI API:** verificar la organización/proyecto que atiende la app, opciones de compartición voluntaria, controles de retención y cualquier residencia regional que se pretenda anunciar. La regla pública es que la API no entrena por defecto salvo opt-in; no publicar que el opt-in está desactivado sin comprobarlo. La documentación diferencia Responses, imágenes y transcripción.
3. **Sites/alojamiento y demás cadena de encargados:** identificar el acuerdo y los roles aplicables al alojamiento. No confundir la localización del frontend o el proveedor DNS con una garantía de residencia de todos los datos.
4. **Transferencias:** concretar destinatario/categoría, ubicación pertinente, decisión de adecuación o garantías aplicables y cómo obtener información o copia. El texto «cumplen RGPD» no sustituye esos datos. Las condiciones públicas no acreditan por sí solas la configuración de una cuenta.

Cuando se acrediten, redactar `internationalTransfers` con esos hechos. Mantenerlo sin aprobar mientras falte la comprobación; no declarar un incumplimiento confirmado únicamente por no disponer todavía de la documentación.

## 7. Salud: resolver la función, no añadir una casilla genérica

No clasificar automáticamente «sin lactosa», «sin cebolla» o una foto culinaria como datos de salud. Tampoco pedir al usuario que explique un diagnóstico para decidir qué base usar. Evaluar el contenido y contexto: una alergia declarada o información que revele una condición de salud exige la consideración del artículo 9.

**Propuesta para una reapertura inicial:** mantener las preferencias de ingredientes sin pedir motivos médicos y evitar incorporar nuevos tratamientos específicos de salud hasta tener un mecanismo adecuado. Cambiar solo el nombre del campo o añadir una advertencia no impide que se traten datos de salud; no dar esa parte por resuelta con el aviso.

Si se mantiene una personalización que utiliza esa información, disponer antes de activarla de:

- Información específica sobre datos, finalidad, destinatarios y conservación.
- Acción afirmativa explícita, separada del alta y sin selección previa. El resto de la app debe poder usarse sin esa personalización.
- Evidencia limitada a cuenta, versión de información, alcance y momento de la elección; no copiar diagnósticos en la prueba de consentimiento.
- Retirada tan accesible como la activación, bloqueo de nuevos envíos/uso y un circuito de supresión. La retirada no debe borrar indiscriminadamente las demás recetas.

Texto de trabajo, **no implantado ni listo para publicar sin datos y controles reales**: «Consiento que [responsable] utilice las restricciones alimentarias que facilito, cuando revelen información de salud, para personalizar mis recetas. Si solicito ayuda de IA para esa personalización, el contenido necesario se enviará a [proveedor confirmado]. Puedo retirar este consentimiento en [control/canal real] y seguir utilizando las demás funciones de la app».

Separar el permiso para guardar/aplicar estas preferencias del envío a IA cuando sean elecciones diferentes. Esta solución de privacidad no certifica el funcionamiento de los filtros de alérgenos: sus defectos funcionales tienen un cierre independiente.

## 8. Alta pública, beta cerrada y reapertura

La etiqueta «beta» o una invitación no sustituyen la información ni la base del tratamiento cuando este queda dentro del ámbito del RGPD. No presumir una excepción doméstica por un número pequeño de cuentas.

| Estado | Conducta propuesta |
|---|---|
| Información o condiciones sin confirmar | Registro cerrado; acceso/recuperación existentes disponibles; página de privacidad accesible. Verificar también el cierre en Supabase Auth. |
| Beta por invitación | Aviso completo antes de recoger datos e invitación controlada desde servidor. Un enlace poco difundido o un botón oculto no constituyen una lista de invitados. No implementar ni enviar invitaciones sin el flujo y destinatarios autorizados. |
| Alta pública | Aviso completo, condiciones del servicio publicadas/versionadas, edad de producto 16 y procedimiento de derechos operativo. Apertura deliberada del servidor y después del cliente, con prueba del caso permitido y del bloqueado. |

Antes de cambiar `registrationConfig.state` a `open`, verificar:

1. Identidad/contacto reales y textos de bases, conservación y garantías aprobados; fecha de aprobación real.
2. Condiciones de servicio accesibles: qué ofrece la beta, límites reales, edad mínima 16 y situación de cobros. No inventar una suscripción, premio de encuesta o renuncia a derechos por ser una beta.
3. Información anterior al envío; distinguir aceptación de condiciones del servicio de consentimiento para tratamientos opcionales. No incluir «acepto la privacidad» como autorización global.
4. Tratamientos de salud y encuesta resueltos conforme a la finalidad elegida, sin tratar decisiones antiguas como consentimiento nuevo.
5. Restricción del servidor comprobada y coherente con la modalidad. Registrar el momento en `serverPolicyVerifiedAt` solo después de comprobarlo. Este campo es un registro de verificación, no una consulta automática a Supabase.
6. Pruebas que preserven login/recuperación, impidan `signUp` cuando está cerrado y demuestren que aprobar el aviso no reabre el registro.

## 9. Procedimiento mínimo de derechos

El enlace de correo abre el cliente de correo; no crea una función de borrado ni ejecuta una solicitud automáticamente.

1. Registrar recepción, cuenta afectada, derecho solicitado y responsable de atenderlo, sin duplicar datos innecesarios.
2. Comprobar la identidad de manera proporcionada. La sesión o el correo de la cuenta pueden aportar evidencia; pedir documentación adicional solo ante dudas razonables y por un canal adecuado.
3. Localizar los datos por identificador: Auth/perfil, estado de cocina, respuestas de encuesta, objetos/fotos, registros vinculados y exportaciones que conserve el responsable. No leer contenido que no sea necesario para atender el derecho.
4. Preparar la actuación y, si es supresión, revisar dependencias y cuentas afectadas. Aplicarla mediante un procedimiento autorizado que no afecte a terceros; no ejecutar aquí eliminaciones reales.
5. Documentar qué se ha suprimido, qué queda limitado o en copias con su motivo y caducidad, y cómo se evitará que una restauración reactive datos suprimidos. El borrado local lo controla cada dispositivo.
6. Responder normalmente en un mes según el artículo 12 RGPD; las prórrogas justificadas se comunican dentro de ese primer mes. Conservar evidencia mínima de la respuesta conforme al plazo que se determine.

La cuenta existente no debe perder acceso a su información por no haberse reabierto el registro. Las copias locales son útiles, pero no sustituyen una respuesta de acceso o portabilidad que deba abarcar otros datos del servidor.

## 10. Fuentes oficiales y alcance de consulta

Consulta en esta sesión: **2026-12-04 (Europe/Madrid)**. Se revisaron los artículos y pasajes pertinentes, no la totalidad de cada documento.

- [RGPD — Reglamento (UE) 2016/679, BOE/DOUE](https://www.boe.es/buscar/doc.php?id=DOUE-L-2016-80807): artículos 5, 6, 9, 12, 13 y 28. Información al recoger, base por finalidad, conservación, categorías especiales, derechos y encargados.
- [LOPDGDD — LO 3/2018, texto consolidado BOE](https://www.boe.es/buscar/act.php?id=BOE-A-2018-16673), actualización publicada 27/12/2025: artículos 6, 7, 11 y 12. Capas informativas, consentimiento específico y derechos.
- [AEPD — consentimiento a la cláusula de privacidad](https://www.aepd.es/preguntas-frecuentes/2-tus-obligaciones-como-responsable-del-tratamiento/6-el-deber-de-informacion/FAQ-0248-sobre-si-el-usuario-tiene-que-dar-consentimiento-a-clausula-de-privacidad): distingue información de consentimiento.
- [AEPD — categorías especiales](https://www.aepd.es/preguntas-frecuentes/2-tus-obligaciones-como-responsable-del-tratamiento/5-bases-legitimadoras-del-tratamiento/FAQ-0215-cuales-son-las-bases-de-legitimacion-para-el-tratamiento-de-las-categorias-especiales-de-datos): excepciones a la prohibición del artículo 9.
- [AEPD — derecho de información](https://www.aepd.es/derechos-y-deberes/conoce-tus-derechos/derecho-de-informacion): contenido de las capas.
- [CEPD — Directrices 2/2019, versión final](https://www.edpb.europa.eu/system/files/documents/files/file1/edpb_guidelines-art_6-1-b-adopted_after_public_consultation_en.pdf): apartados 19–23 y 32–35 sobre necesidad contractual; distinción de consentimiento y categorías especiales. PDF de 16 páginas, consultados extractos pertinentes.
- [LSSI — Ley 34/2002, BOE](https://www.boe.es/buscar/act.php?id=BOE-A-2002-13758), actualización publicada 23/01/2025: artículo 10 y definición de servicio/actividad económica, para no convertir NIF y domicilio en campos universales del RGPD.
- [OpenAI — controles de datos de la API](https://developers.openai.com/api/docs/guides/your-data): uso para entrenamiento por defecto, opciones de cuenta y diferencias de retención por endpoint.
- [OpenAI — DPA](https://openai.com/policies/data-processing-addendum/), efectivo 01/01/2026: incorporación al acuerdo y roles.
- [Supabase — DPA](https://supabase.com/legal/customer-resources/data-processing-addendum): incorporación al acuerdo, cláusulas contractuales tipo y eliminación de proyecto/cuenta contractual.
- [Supabase — residencia y transferencias](https://supabase.com/legal/privacy-resources/data-residency-and-transfers-faq), versión 06/10/2026: región de datos principales y otros tratamientos.
- [Supabase — copias de seguridad](https://supabase.com/docs/guides/platform/backups): dependencia del plan y alcance de DB frente a objetos Storage.

La documentación pública describe condiciones generales del proveedor. No prueba la aceptación/configuración de una cuenta concreta, ni sustituye la verificación de una eliminación o exportación real.
