# Cierre de beta privada — candidata de compresión — 15/12/2026

Estado: PARCIAL. Este documento describe código candidato y comprobaciones realizadas; no acredita publicación.

## Comprobado en esta sesión
- PR #25 fusionada en main, commit 32199a9597a438efb3d87f0c27301a022dbff938.
- Site original appgprj_6aa3e640a9d081919645f6d363a18856, URL https://the-chef-piloto.mikel1970.chatgpt.site, última versión guardada 121. Acceso custom con un único propietario, sin invitados ni grupos. No se han cambiado permisos.
- Proyecto definitivo Supabase nrtmmepynzczfdddvohh, ACTIVE_HEALTHY.
- Consulta SQL de solo lectura: library-steps 1069 objetos / 81033488 bytes; registered-recipe-images 592 / 63236774 bytes; recipe-photos 215 / 235297753 bytes.
- El generador compartido solicita WebP 1024×1024, sin compresión explícita. Los objetos editoriales consultados son WebP.
- El entorno de ejecución no arrancó: provisioning failed / environment unavailable. No se pudo preparar checkout, compilar localmente ni empaquetar el Site.

## Implementación candidata
- Compresión de nuevas fotos al guardar, antes de calcular hashes y sincronizar: lado máximo 1024, miniaturas 384, proporción conservada, WebP calidad 0.78. Si el navegador usa PNG como alternativa, se conserva su MIME real.
- Las imágenes pequeñas dentro del límite se conservan cuando recodificar aumenta el tamaño.
- Se vuelve a comprobar la cuenta activa después de comprimir y antes de escribir.
- Lecturas, migración de cachés anteriores y objetos remotos existentes no se recomprimen.
- Generación de nuevas imágenes: output_compression 78 en las opciones compartidas. No cambia el modelo, la autorización, los presupuestos ni los prompts.
- 1024/384/78 son decisiones de implementación para móvil; no se afirma haber recuperado los parámetros exactos de la optimización histórica.
- Regresión con codificador real del navegador para dimensiones, proporción, reducción de tamaño, rechazo de imagen inválida y ausencia de inflación en imágenes pequeñas. Los tests existentes de sincronización mantienen un doble de compresión para aislar permisos/conflictos de la codificación.

## Pendiente antes de cierre
1. CI satisfactoria de la candidata, incluyendo la prueba real de compresión.
2. Integrar PR #24 únicamente con CI y estado de fusión aptos; comprobar conjunto con #25.
3. Ejecutar validación completa: npm run validate (la CI histórica no incluye todos sus comandos).
4. Desplegar y comprobar las funciones que consumen image-model.ts, conservando todos sus módulos, secretos y verify_jwt. El cambio en GitHub no cambia funciones ya desplegadas.
5. Con entorno disponible, abrir el repositorio del Site mediante su asistente, sincronizar commit GitHub aprobado, compilar, empaquetar y publicar en el mismo proyecto y audiencia.
6. Pruebas del piloto: autenticación, propuesta única/cero propuestas, selección explícita sin generación automática, nutrición/raciones, nueva foto y miniatura sincronizadas, lectura de fotos anteriores. Prueba física de Safari/PWA iOS pendiente.
7. Registrar SHA final GitHub, commit y versión Sites, despliegue y resultados. No declarar cerrada la beta mientras falten estas evidencias.

No se han modificado datos, usuarios, objetos, RLS ni configuración del Supabase definitivo.

## Actualización de integración
PR #24 fusionada en 8016c9eb2bf5907b1633df4817f06c3244200c47 tras CI 49429936741 satisfactoria, SHA comprobado 913279ebcf50f34ca78b3db9b2aaf319c820df83. Esta candidata incorpora su main y conserva las regresiones de propuesta única.
La CI de esta candidata ejecuta npm run validate completo antes de las pruebas de navegador y del build de Pages.
