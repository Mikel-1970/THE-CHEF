# ¡A la mesa! · Beta · By VollDium

Aplicación de recetas con biblioteca editorial, búsqueda, propuestas con IA, cocina con los productos disponibles, recetas guardadas y modo cocina. La web actual está publicada en [¡A la mesa!](https://the-chef-piloto.mikel1970.chatgpt.site).

Este repositorio es la fuente canónica del código que se publica en Sites. La app usa cuentas, Supabase, sincronización entre dispositivos y servicios de IA con coste. Los documentos históricos de `docs/` conservan su fecha.

## Alcance vigente

La V1 aceptada se mantiene: decidir qué cocinar, aprovechar ingredientes, buscar en la biblioteca, adaptar comensales, importar recetas, guardar favoritas, consultar historial, preparar la lista de compra y cocinar paso a paso. Las fotos y los PDF ya forman parte del producto. La biblioteca editorial conserva 244 recetas y 1.069 pasos; los identificadores se mantienen para reutilizar las imágenes existentes.

La despensa permanente, la planificación semanal y la nutrición avanzada siguen fuera del alcance activo. Las rutas antiguas redirigen; no hay que reactivar pantallas por el mero hecho de que su código histórico siga en el repositorio. La cocina se clasifica por países. La identidad visible es **¡A la mesa! · By VollDium**.

## Arquitectura y datos

| Capa | Responsabilidad |
|---|---|
| React 18, TypeScript y Vite | Interfaz, filtros deterministas, escalado, validación, temporizador, PDF y acceso a los servicios |
| `src/services/recipeCatalog.ts` y `src/data/` | Biblioteca editorial y normalización de recetas; las recetas personales no se sustituyen silenciosamente |
| `AppContext` y servicios de sincronización | Estado por cuenta, revisión optimista, conflictos, copias de recuperación y cambios pendientes |
| Supabase Auth y PostgreSQL | Identidad, permisos, RLS, planes, límites y estado de usuario |
| Supabase Storage | Fotos privadas por cuenta e imágenes editoriales de elaboraciones |
| Edge Functions | Autorización del gasto, acceso al proveedor de IA, importación de fuentes e imágenes |
| GitHub | Fuente canónica del código y de su historial. `main` contiene las integraciones aprobadas |
| Sites | Alojamiento del frontend. Cada versión publicada se vincula al commit de GitHub del que procede |

La petición de recetas del frontend publicado utiliza actualmente `recipes-preview` porque `__PRIVATE_PREVIEW__` está activado en `vite.config.ts`. Ese nombre es histórico y no describe la audiencia del sitio. También siguen protegidas las rutas `recipes`, `recipes-candidate`, `chef-media` y `chef-media-candidate`.

La encuesta beta se retiró: sus pantallas y rutas ya no forman parte del frontend y el backend piloto rechaza nuevos envíos. Las respuestas existentes se conservan; no se borran con este cambio.

El historial de migraciones de `supabase/migrations/` está alineado con el registro del piloto. La migración de metadatos de proveedor y la retirada de encuesta se aplicaron el 10 de diciembre de 2026. La antigua `20261027225624_monetization_security.sql` queda en `supabase/legacy-migrations/`: no figura en el historial aplicado del piloto y no debe ejecutarse encima del backend actual, porque vuelve a definir funciones antiguas. La reconstrucción completa de una base vacía sigue sin estar acreditada.

Los secretos de OpenAI y la clave `service_role` permanecen en el servidor. Las claves publicables del cliente no conceden privilegios de servidor. Cada operación con IA vuelve a autenticar al usuario y pasa por las reservas, presupuestos y deduplicación del backend. La generación editorial de pasos exige propietario o trabajador autenticado; los miembros pueden leer imágenes ya preparadas.

## Preparación local

Usar Node.js 24 y el lockfile versionado. En un checkout nuevo:

```sh
npm ci
npm run dev
```

En el entorno gestionado de Sites, usar sus asistentes oficiales de instalación, preview, compilación y publicación. No arrancar un segundo servidor si `sites-preview` ya administra uno.

`.env.example` documenta únicamente variables públicas. Crear `.env.local` solo cuando haya que apuntar a otro entorno; nunca guardar secretos en variables `VITE_`. Un entorno de prueba necesita sus propias cuentas y datos sintéticos. No copiar sesiones o credenciales de producción a pruebas.

## Verificación y compilación

```sh
npm run validate
```

El flujo incluye las regresiones de comportamiento, las correcciones REVAPP, la cobertura nutricional, la comprobación de recetas, el backend anterior, las Edge Functions y la compilación. El chequeo Edge local usa TypeScript y un adaptador mínimo del runtime; el despliegue en Supabase verifica además la compilación real de Deno.

Las pruebas automatizadas simulan las llamadas de IA. Pasarlas no acredita calidad de una generación real ni una prueba física en iOS. Los fixtures de `tests/fixtures/` permiten comprobar interacciones concretas en navegador sin cuentas reales. Las pruebas que necesiten autenticación, envío, gasto o borrado real requieren un entorno de prueba definido.

La cobertura nutricional distingue conjuntos para no confundir sus denominadores:

| Conjunto | Fichas | Cálculos reproducibles | No disponibles |
|---|---:|---:|---:|
| Catálogo técnico final | 262 | 174 | 88 |
| Biblioteca editorial visible | 244 | 174 | 70 |
| Base original del script nutricional | 214 | 174 | 40 |

Los 88 casos técnicos no disponibles incluyen 20 pendientes originales, 50 editoriales añadidos y 18 internos. La base original incluye además 20 referencias excluidas de la biblioteca visible. Las cifras originales sin trazabilidad se conservan en su fuente; no se ha demostrado que fueran falsas. El chequeo histórico de recetas cubre 194 fichas, y las nuevas regresiones verifican el catálogo técnico y las 244 editoriales con 1.069 pasos.

Las restricciones comparan ingredientes declarados, sin certificar trazas. Los tres panes con enfriado sin cuantificar muestran un mínimo y no se prometen dentro de un tiempo máximo. La validación estricta del uso de ingredientes se aplica a nuevas entradas; en la lectura de recetas privadas heredadas se conserva la consulta y se muestra como advertencia, sin reescribir los datos.

`npm run build` genera `dist/`. Las pantallas secundarias se cargan al abrirlas. PDF, OCR y otros recursos de importación se solicitan cuando se necesitan. El tamaño de `public/` no equivale a la descarga inicial; medir los recursos de entrada y sus dependencias, además de métricas reales de carga cuando se disponga del dispositivo.

La PWA funciona con red. El service worker no promete una biblioteca completa sin conexión y conserva las cachés fotográficas por cuenta. HTML y service worker se revalidan; los recursos de compilación con huella admiten caché larga.

## Publicación y reversión

GitHub es la fuente canónica del código. Los cambios se integran en `main` por PR y GitHub Actions ejecuta las comprobaciones. Sites es el único canal de publicación del frontend. Fusionar una PR actualiza el código en GitHub. La publicación del piloto requiere una acción manual autorizada.

1. Identificar el SHA completo que se va a publicar. Compilar desde una copia limpia con Node 24, el lockfile y la configuración del entorno correspondiente. La CI debe pasar para ese SHA.
2. Desplegar la candidata en el Site privado de pruebas con un Supabase separado. Validar acceso, sincronización y los recorridos afectados con cuentas y datos sintéticos.
3. Antes de publicar el piloto, comprobar los permisos actuales en Sites y la compatibilidad con las funciones y migraciones activas. Aplicar solo cambios de backend revisados para esa publicación. Mantener los secretos en cada entorno.
4. Con autorización, sincronizar el código del commit aprobado al repositorio de publicación de Sites, empaquetar el frontend y publicar en el proyecto del piloto. Conservar su identidad y audiencia. Registrar el SHA de GitHub, el commit y número de versión de Sites, el estado del despliegue y los cambios de backend asociados.

Para revertir el frontend, volver a publicar la versión anterior guardada en Sites. Antes de cambiar el backend, conservar los paquetes de las funciones activas con sus módulos compartidos y revisar la compatibilidad con el esquema. Preparar una reversión específica para cualquier cambio de esquema. Probar restauraciones en el entorno aislado.

Las migraciones históricas inicializan la identidad de propietario de este proyecto. Una reconstrucción desde cero exige revisar ese requisito y el historial anterior; no se ha demostrado una restauración completa en un proyecto vacío. Una copia de código tampoco acredita un backup de datos, Auth y Storage.

## Coste, conservación y modelos

Las Responses se envían con `store:false`. Esto configura el almacenamiento de respuestas; no sustituye la revisión de contratos, transferencias o conservación aplicable del proveedor.

El servidor devuelve uso agregado de todos los intentos, incluidos reintentos, y una estimación en USD cuando existen los contadores necesarios. Los valores desconocidos son `null`. Los créditos internos, los tokens y el dinero son magnitudes diferentes. El catálogo de tarifas es `openai-standard-2026-12-03`; no representa la factura, impuestos, descuentos o conversión a euros.

La tabla aditiva `ai_provider_attempts` requiere la migración `revapp_provider_usage_metadata`. Su uso solo se activa con `ALM_PROVIDER_TELEMETRY=true`, después de comprobar migración, permisos y RLS. Con el ajuste desactivado se devuelve consumo en memoria y `persisted:false`; no se llama a las RPC nuevas. Si la persistencia está activada, un fallo al iniciar su registro impide llamar al proveedor. Los errores de cierre solo reintentan guardar metadatos, nunca regeneran contenido.

`ALM_IMAGE_MODEL` permite `gpt-image-2`, `gpt-image-2.6-flare` y `gpt-image-2.6-sunburst`. El valor por defecto sigue siendo `gpt-image-2`. Para 2.6, `ALM_IMAGE_COMPLEXITY` permite `low`, `medium` y `high`; calidad, complejidad y resolución son ajustes distintos. Antes de cambiar el modelo efectivo se debe verificar acceso, calidad, latencia y coste con una muestra controlada. Las imágenes ya guardadas no se regeneran por cambiar el modelo.

Referencias oficiales, consultadas el 3 de diciembre de 2026:

- [Precios de OpenAI](https://developers.openai.com/api/docs/pricing.md).
- [Retiradas de modelos](https://developers.openai.com/api/docs/deprecations.md): GPT-Image-2 tiene retirada anunciada para el 10 de febrero de 2027.
- [Generación de imágenes](https://developers.openai.com/api/docs/guides/image-generation.md).
- [Aviso de seguridad Vite corregido en 6.4.6](https://github.com/vitejs/vite/security/advisories/GHSA-p4f5-76q4-ffq7).
- [Cabeceras de recursos estáticos de Cloudflare](https://developers.cloudflare.com/workers/static-assets/headers/).

## Privacidad y operaciones pendientes

`/#/privacidad` es accesible antes de iniciar sesión. La configuración de `src/config/privacy.ts` permanece como borrador hasta completar identidad real del responsable, contacto de derechos, bases, conservación y transferencias. El código no convierte la marca comercial en responsable jurídico ni declara aprobada una información pendiente.

El borrado del dispositivo prepara una copia de los datos de esa cuenta, fotografías y cambios pendientes; requiere que el usuario la descargue y confirme, pausa sincronización, cierra la sesión local y elimina las copias del dispositivo. Conserva los datos de la nube y de otras cuentas. Su copia de seguridad debe guardarse con cuidado porque contiene datos personales.

El piloto tiene aplicada `revapp_provider_usage_metadata`; la activación del ajuste `ALM_PROVIDER_TELEMETRY` en el entorno de funciones no se modificó ni se verificó en este cambio. La validación separada de encuesta se retiró del plan y las respuestas históricas se conservan. La protección gestionada frente a contraseñas filtradas sigue pendiente; Supabase la ofrece en Pro o superior.
