# M01 · Fidelidad de foto/vídeo

Baseline: Sites v96. Evidencia del usuario del 3 de noviembre de 2026: el vídeo muestra pasta larga, cherry, ricotta, parmesano, albahaca, horno y triturado. El PDF «Pasta en salsa de tomate cremosa» conserva el fallo: pasta corta, tomate triturado, nata, cebolla y ajo.

## Corrección

- Separar extracción de fuentes de evaluación de un plato terminado. Esta última se conserva para la foto del resultado.
- Muestrear entre 12 y 18 imágenes independientes, conservando proporción y resolución hasta 1280 px, tiempo de cada imagen y detalle alto. Se mantiene el límite de cinco minutos y 100 MB.
- Combinar transcripción y fotogramas en un registro estructurado: ingredientes observados/dudosos, acciones con evidencia, cantidades explícitas e incógnitas.
- Conservar el registro completo durante identificación y generación; evitar el paso de identificación generativa cuando ya existe un registro.
- Desactivar la instrucción creativa para importaciones. Exigir que las estimaciones se identifiquen como tales.
- Comprobar ingredientes, técnicas, etapas y orden contra el registro antes de guardar. Un único intento de corrección; un segundo fallo impide guardar y conserva la fuente. La corrección explícita del usuario prevalece solo en lo que modifica.
- Mantener cancelación, tiempos máximos, imagen pendiente y revisión de duplicados.
- Las operaciones nuevas usan la misma autenticación, autorización y reserva de créditos que la evaluación visual (`evaluate-dish`, 3 créditos por llamada); no se cambia el esquema ni se omite la facturación. Máximo de 18 MB en extracción; comprobación limitada a 128 KB.

## Verificación y límites

Build de producción y comprobación de funciones del sitio correctos. Pruebas con proveedores simulados: registro completo, una reparación, bloqueo tras segundo fallo, corrección del usuario, cancelación, contrato de imágenes con detalle alto, límite de fotogramas, autenticación y reserva de créditos. Regresión de cancelación de generación y preparación de foto, límites multimedia y revisión de duplicados correctas.

No equivale a una ejecución real del proveedor con el vídeo del usuario. M01 sigue pendiente de esa comprobación tras la publicación; no se declara superada la fidelidad real solo por pasar las pruebas simuladas.
