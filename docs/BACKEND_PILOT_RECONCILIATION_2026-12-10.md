# Reconciliación del backend piloto · 10-12-2026

## Resultado

Se contrastó la fuente actual de GitHub con el proyecto Supabase piloto `nrtmmepynzczfdddvohh`. No se repitieron las migraciones A1 que ya constaban como aplicadas.

| Área | Comprobación y resolución |
|---|---|
| Historial de migraciones | Se alinearon los nombres/versions de los ficheros versionados con los registros que ya existían en el piloto. La migración de imágenes del catálogo queda en `20261204182638`, igual que el backend. |
| Migración de uso de IA | `revapp_provider_usage_metadata` se aplicó como `20261210083529`. Se comprobó la tabla `ai_provider_attempts`, las dos RPC y RLS activa. |
| Encuesta | `retire_beta_survey` se aplicó como `20261210083539`. El rol `authenticated` ya no puede ejecutar el envío ni el panel. Las dos respuestas históricas siguen en `beta_feedback`; no se borraron filas. |
| Endurecimiento del propietario | La fuente registra el endurecimiento ya aplicado el 9 de diciembre como `20261209004036`. La función activa `is_mesa_owner()` comprueba el identificador real del propietario. |
| Edge Functions | Las 12 funciones activas y sus módulos comparados coinciden byte a byte con la fuente después de incorporar el cierre de `a1-backup-readonly` (HTTP 410), alinear `admin-users` con su versión segura activa y corregir el identificador de propietario en `library-steps`. |
| Migraciones de noviembre | Se conservaron los ficheros y sus operaciones; sus versiones se alinearon con los registros del piloto. Las migraciones A1 ya aplicadas no se ejecutaron de nuevo. |
| Base de monetización histórica | `20261027225624_monetization_security.sql` no aparece en el historial aplicado, aunque sus objetos están presentes. Se movió a `supabase/legacy-migrations/` para evitar que una futura sincronización la vuelva a ejecutar y reemplace funciones activas con definiciones anteriores. |

## Retirada de encuesta

La interfaz ya no importa ni expone `/encuesta-beta` o `/encuesta-beta/resultados`; ambas rutas antiguas terminan en Inicio. Se eliminaron sus dos pantallas y sus estilos, el cliente RPC y las referencias del tutorial. El aviso de privacidad aclara que no se admiten respuestas nuevas y que las anteriores siguen vinculadas a la cuenta. Las tablas `beta_feedback`, `survey_receipts` y los campos históricos del perfil se conservan para no perder registros.

## Límites de la verificación

- Las respuestas históricas se contaron después de aplicar una migración que solo revoca permisos; el SQL no contiene borrados. No se realizó una consulta de lectura de respuestas ni se copiaron comentarios personales.
- Las funciones de persistencia del uso de IA ya están disponibles en PostgreSQL, pero no se inspeccionó ni modificó el valor de `ALM_PROVIDER_TELEMETRY`. Tampoco se realizaron llamadas reales a proveedores.
- El fichero de monetización movido a legacy conserva un estado anterior a los registros gestionados del piloto. No se ha certificado un bootstrap reproducible de una base vacía ni una restauración completa de Auth, Storage y datos.
- Esta comprobación no acredita una prueba física nueva en iOS. Las pruebas automatizadas simulan proveedores y no sustituyen esa prueba.
