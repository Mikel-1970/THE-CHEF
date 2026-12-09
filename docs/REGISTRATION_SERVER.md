# Cierre temporal de nuevas altas en Supabase Auth

## Objetivo y estado

Mientras la información de privacidad siga en borrador, el registro público debe permanecer cerrado en Supabase Auth. La aplicación debe mantener disponibles el inicio de sesión y la recuperación de contraseña de las cuentas existentes.

El bloqueo de la interfaz y la configuración del servidor son controles diferentes. Publicar una interfaz que no ofrezca registro no cambia por sí mismo el servicio Auth. Este documento y el comprobador no aplican cambios de producción.

**Estado de la intervención: cierre del servidor pendiente de aplicar y verificar.** El estado previo de lectura se registra al final de este documento. No debe interpretarse una captura anterior ni la existencia del script como prueba de cierre actual.

## Cambio nativo previsto

En el Dashboard del proyecto, dentro de la configuración de Authentication, desactivar **Allow new users to sign up** y guardar. Mantener el proveedor de correo y las opciones de acceso y recuperación existentes.

La operación equivalente de Management API modifica un único campo:

```http
PATCH https://api.supabase.com/v1/projects/{ref}/config/auth
Content-Type: application/json

{"disable_signup": true}
```

El canal necesita autorización de gestión de Auth. La referencia actual declara `auth:write` para OAuth, o `auth_config_write` y `project_admin_write` para tokens granulares. El MCP utilizado en esta intervención no expone ese endpoint. No debe sustituirse con un trigger sobre `auth.users`, cambios de roles o cambios del modo de lectura de la base de datos.

Si el Dashboard solicita autenticación, el propietario debe completar el acceso por el canal seguro del navegador. No se deben pegar contraseñas, códigos ni tokens de gestión en el repositorio o en el chat. La disponibilidad del conector SQL no implica disponer de permisos para la Management API.

Este interruptor bloquea el autorregistro público. Las facultades administrativas, incluidas las invitaciones, son una vía privilegiada distinta: mantenerlas sin uso durante el cierre. La opción no es una revocación de sesiones existentes ni un mecanismo de eliminación de cuentas.

## Comprobación de solo lectura

Requiere Node.js 18 o posterior y acceso de red al servicio del proyecto. No instala dependencias.

Desde la raíz del repositorio:

```sh
# Observación previa: un registro abierto no convierte esta lectura en fallo.
node scripts/check-registration-server.mjs --observe

# Criterio de aceptación tras aplicar el cierre; es también el modo por defecto.
node scripts/check-registration-server.mjs --require-closed
```

El script extrae las constantes públicas de `src/services/supabaseClient.ts` sin importar ni ejecutar el cliente. Si existen `VITE_SUPABASE_URL` o `VITE_SUPABASE_PUBLISHABLE_KEY` en el proceso, usa la misma precedencia que el cliente. No carga archivos `.env`. El destino debe ser el origen HTTPS de un proyecto alojado en `supabase.co`, sin ruta, credenciales ni parámetros. Si el formato de la configuración del cliente cambia, falla de forma explícita mediante su código de salida.

Solo admite una clave `sb_publishable_...` o un JWT identificado como `anon`. Rechaza claves secretas o `service_role`. Hace **una única petición GET a `/auth/v1/settings`**, sin cookies, sesión de usuario, redirecciones ni reintentos, con un límite de 12 segundos y 64 KiB de respuesta. No llama a `/signup`, `/recover`, `/otp`, `/invite` ni a otras operaciones de escritura.

La salida contiene exclusivamente la marca UTC, el estado HTTP y tres indicadores públicos:

- `disable_signup`: `true` acredita que el servicio publica el cierre de altas en ese momento.
- `email`: estado del proveedor de correo. Debe conservar el valor aprobado; para el acceso por correo vigente, se espera `true`.
- `anonymous`: estado del proveedor de usuarios anónimos. No debe activarse como alternativa al cierre.

Los valores `null` significan que no se pudo obtener una observación válida; no equivalen a `false`. El script nunca imprime claves, URL, respuesta completa ni mensajes de error del servicio. No consulta configuración de SMTP, tokens de sesión ni registros de usuarios.

| Código de salida | Significado |
| --- | --- |
| `0` | Lectura válida en modo `--observe`, o cierre confirmado en el modo que lo exige. |
| `1` | Lectura válida, pero `disable_signup` es `false` cuando se exige el cierre. |
| `2` | Argumentos o configuración local no admitidos; no se realiza ninguna petición. |
| `3` | Error de red, tiempo agotado, HTTP distinto de 200 o respuesta no válida. No acredita cierre. |

El modo `--require-closed` exige únicamente el booleano de cierre. Revisar también los indicadores de correo y acceso anónimo frente al estado previo. La lectura prueba configuración del servidor; no prueba un login completo, entrega de correo, recuperación, aceptación jurídica ni todos los proveedores OAuth. No se envían altas de prueba, ni siquiera con cargas deliberadamente inválidas.

Si se dispone de Management API, puede corroborarse con `GET /v1/projects/{ref}/config/auth`. Filtrar en memoria los campos necesarios antes de mostrar o guardar el resultado: la respuesta administrativa puede incluir valores sensibles de SMTP o proveedores. El endpoint público utilizado por el script evita esa exposición.

## Privacidad, términos, edad y reapertura

La reapertura requiere una decisión explícita del responsable; ningún despliegue de la interfaz debe activar automáticamente las altas del servidor.

Antes de esa decisión deben estar aprobados y publicados el aviso de privacidad y los términos aplicables, con datos reales del responsable, contacto para derechos, finalidades y bases, conservación y transferencias. El estado de privacidad debe superar el criterio de aprobación de `src/config/privacy.ts`; cambiar solo la etiqueta de borrador no sustituye completar ni aprobar esa información.

El flujo de alta debe exigir la confirmación de **16 años o más** como regla de admisión del producto, junto a la aceptación explícita de los términos publicados y la presentación accesible del aviso de privacidad. Esta regla de edad no se presenta como un umbral legal universal. Los controles no deben estar premarcados; la lectura del aviso y la aceptación contractual no deben confundirse con un consentimiento genérico para cualquier tratamiento. Deben conservarse únicamente las evidencias mínimas que se hayan definido para esas acciones.

Los controles del formulario son necesarios para una experiencia coherente, pero no constituyen una defensa frente a llamadas directas al API. Antes de reabrir, definir y verificar la exigencia de las condiciones de admisión en servidor para todas las vías públicas de creación que se habiliten. Una declaración de edad es una declaración del usuario, no una verificación documental de identidad.

Solo después de esa revisión y de la autorización expresa se podrá volver a activar **Allow new users to sign up** (`disable_signup: false`). Registrar fecha, responsable y versiones de los textos, comprobar el estado con `--observe` y ejecutar las verificaciones funcionales que se autoricen. Tras una reapertura autorizada, el modo `--require-closed` fallará por diseño y no debe usarse como criterio de disponibilidad general.

## Alternativa mediante Auth Hook

`Before User Created` está documentado para Free y Pro y puede rechazar el alta antes de crear al usuario. Para un cierre general se prefiere el interruptor nativo, que no requiere código ni esquema adicional.

Un hook solo tendría sentido si se necesita una política selectiva de admisión. La función Postgres debería ser mínima, sin privilegios elevados innecesarios, con ejecución restringida a Auth y errores controlados. La alternativa HTTP requiere además firma y disponibilidad del endpoint. Ambas necesitan activación en la configuración de Auth: crear una función mediante SQL no conecta automáticamente el hook. No se ha instalado ninguno en esta intervención.

## Evidencia previa

Lectura real realizada con `--observe`, código de salida `0`, mediante una única petición GET:

```json
{
  "checked_at_utc": "2026-12-03T23:49:00.695Z",
  "http_status": 200,
  "disable_signup": false,
  "email": true,
  "anonymous": false
}
```

**VERIFICADO en esa lectura: el servidor permite nuevas altas.** El proveedor de correo está activo y el acceso anónimo desactivado. El código `0` de `--observe` solo confirma una lectura válida; no acredita el cierre. La aplicación de `disable_signup: true` permanece pendiente hasta que un canal de gestión autorizado permita realizarla y el comprobador confirme el estado efectivo.

Se comprobó únicamente la presencia del nombre `SUPABASE_ACCESS_TOKEN` en el entorno de ejecución: no estaba presente. No se leyó ni mostró ningún valor de token de gestión. El Dashboard exige autenticación y su acceso seguro se resuelve por separado.

Validación del comprobador: sintaxis de Node correcta y siete casos sintéticos con `fetch` sustituido, sin red ni llamadas a Auth: cierre, apertura con cierre obligatorio, modo de observación, respuesta incompleta, fallo de red sin exposición del error, argumento desconocido y rechazo de clave privilegiada. Los siete pasaron. Estos casos validan el comprobador, no un registro ni una recuperación reales.

## Fuentes oficiales consultadas

- [Configuración general de Auth](https://supabase.com/docs/guides/auth/general-configuration).
- [Actualización de configuración de Auth](https://supabase.com/docs/reference/api/v1-update-auth-service-config).
- [Lectura de configuración de Auth](https://supabase.com/docs/reference/api/v1-get-auth-service-config).
- [Implementación pública del endpoint de settings](https://github.com/supabase/auth/blob/master/internal/api/settings.go).
- [Documentación del servidor Auth y vías administrativas](https://github.com/supabase/auth).
- [Auth Hooks: disponibilidad y modelo de permisos](https://supabase.com/docs/guides/auth/auth-hooks).
- [Before User Created](https://supabase.com/docs/guides/auth/auth-hooks/before-user-created-hook).

Fecha de consulta: 3 de diciembre de 2026. La configuración efectiva del proyecto debe acreditarse con la fecha de cada lectura, no deducirse de estas referencias.
