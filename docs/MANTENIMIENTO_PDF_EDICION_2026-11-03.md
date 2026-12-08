# Mantenimiento posterior a V1 · 3/11/2026

Baseline: V1 cerrada por decisión del usuario sobre v102. No se reabren C0/F3/F4.

## Cambios

- PDF: portada según composición de la ficha de receta (logo, título, descripción, etiquetas, foto, métricas, nutrición y raciones). Todas las hojas interiores repiten la parte superior completa sin foto. Orden: ingredientes, mise en place, recomendaciones, puntos críticos; se conservan conservación y elaboración. Cantidades escaladas y foto elegida conservadas. Exportación local sin generación IA.
- Editar receta: nombre, descripción, tipo de cocina, estilo, comida y dificultad. Datos privados por cuenta, sincronizados en el estado existente y superpuestos sin modificar el catálogo compartido ni ingredientes/pasos. Cancelar no guarda; comprobación de escritura y protección ante datos corruptos. Purga retira también la edición.
- Ajoblanco `lib-065`: ensayo explícito de cuatro imágenes, una por paso. Botón en ficha, ilustraciones en elaboración y PDF. Reutilización de imágenes ya guardadas, sin generación por lectura/exportación; cancelación y resultados parciales conservados. No se activa para otras recetas.
- Fotografías de pasos: misma cuenta y receta; cachés y Storage privados, sincronización y purga extendidas a `step-N`.

## Backend y coste

Migración aplicada `20261103143556_recipe_step_photos.sql`. `chef-media` ACTIVE v8; control de acceso existente conservado y solicitud sin sesión rechazada con 401. Proveedor y formato existentes: GPT Image 2, low, 1024×1024, webp. Solo se añade el prompt específico del paso. Informe de seguridad sin advertencias nuevas frente a baseline.

Estimación oficial de salida: 0,006 USD/imagen. Cuatro pasos: 0,024 USD adicionales; con foto principal: 0,030 USD. Añadir prompts y generación textual; no incluye impuestos, almacenamiento ni transferencia. No es coste exacto facturado. Fuentes oficiales consultadas: https://platform.openai.com/docs/guides/image-generation y https://openai.com/api/pricing/ .

## Verificación y límites

`npm run validate` completo superado: regresión, nutrición, integridad de recetas, TypeScript de funciones y build. Nuevas pruebas de edición y de generación por paso con proveedor simulado: validación, preservación del catálogo/pasos, persistencia, errores, cancelación/cambio de cuenta, reutilización sin cargo y prompt diferenciado. Sincronización/purga de fotos de paso añadidas a regresión.

PDF real abierto/renderizado con PDF.js y estilos completos/tamaño raíz 20px: Ajoblanco canónico 5 páginas (2.426.817 bytes); edición de nombre/cocina comprobada en formulario y PDF, 6 páginas; título largo 6 páginas (3.277.508 bytes). Prueba extensa: 19 páginas (14.109.537 bytes), 45 ingredientes y 110 marcadores de texto en un paso, con verificación de conservación total y límites de página.

No se han ejecutado las cuatro llamadas pagadas de imágenes: calidad visual y resultado real del ensayo pendientes de activar el botón autenticado. No se atribuye prueba física nueva en iPhone/Android ni sincronización simultánea de estas imágenes reales.

## Limpieza de cuentas · BLOQUEADA

Dos cuentas de ensayo identificadas con dominio `example.invalid`, verificadas sin estados, referencias, elecciones ni objetos. El intento de borrado autorizado recibió `SQL execution was declined`. No se ha reintentado por otra vía ni se ha eliminado ninguna cuenta. Se conserva pendiente separado del resto del mantenimiento.

## Publicación

Publicada **v103**, commit de aplicación `f002f0db6c0011ab61edac67b6e9887c3a788fa5`. Versión guardada `appgprj_6aa3e640a9d081919645f6d363a18856~appgver_448b06dc04ac8191bf158bd083307ee8`. Despliegue `appgdep_6ae9f4fd6d788191a4dd5aede061cd0c`, estado nativo `succeeded`. URL https://the-chef-piloto.mikel1970.chatgpt.site . Audiencia existente conservada.

## Corrección posterior · proporción de fotografías

Petición del usuario: mantener las proporciones de las fotos del PDF y retirar los rótulos de ilustración IA. Portada y fotos de pasos usan dimensiones explícitas calculadas con el tamaño natural de cada imagen; reducción uniforme dentro del espacio disponible, sin ampliar por encima del tamaño natural ni estirar/recortar para rellenar. La portada centra la fotografía. No se depende de `object-fit`, cuya captura no era fiable.

Retirados los rótulos IA bajo las imágenes de ficha, elaboración y PDF; se conserva el número de paso. No se regeneran ni modifican los archivos de imágenes ya guardados.

Verificación: build de aplicación superado. QA del PDF real con imagen sintética vertical/panorámica y comprobación de relación ancho/alto en las fotografías. Publicada corrección **v104**, commit `0200ff499e9025ea03e37743e412c9e4896fff17`; versión `appgprj_6aa3e640a9d081919645f6d363a18856~appgver_e9762aaa9164819199035741eb6d8e91`; despliegue `appgdep_6ae9f8c0e6888191af78ed4ee77a9492` con resultado nativo `succeeded`. Ambos PDF de prueba conservan proporciones y contenido, cinco páginas cada uno; círculos de control sin deformación en el PDF renderizado.
