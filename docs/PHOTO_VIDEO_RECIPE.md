# Foto/Video Receta

Flujo actual: archivo o enlace accesible → extracción → identificación corregible → generación final → comprobación de fidelidad → revisión de duplicados si procede → guardado. No se exige un editor de borrador ni una confirmación adicional.

Las fotografías y los vídeos se extraen con un endpoint específico; la evaluación de la foto del plato terminado sigue siendo independiente. Los vídeos admiten hasta 100 MB y cinco minutos, con 12–18 fotogramas independientes de hasta 1280 px, orden temporal, subtítulos y transcripción cuando es posible. No equivale a inspeccionar cada instante; la compatibilidad depende del navegador y códec.

El registro de la fuente conserva ingredientes con evidencia y grado de certeza, acciones ordenadas, cantidades explícitas e incógnitas. Se entrega completo a la generación. Los valores no documentados se estiman y se identifican como tales. Se comprueba el resultado antes de guardar, con una única corrección automática; si persisten diferencias, la fuente queda disponible y la receta no se guarda. Una corrección explícita del usuario prevalece en lo que modifica.

Enlaces de vídeos requieren acceso público y CORS. Para páginas se lee el texto accesible mediante el proxy protegido; no se afirma haber visto vídeos incrustados ni se eluden bloqueos o autenticación.

Se mantienen cancelación tanto en análisis como en generación, límites de tiempo, recuperación de la imagen pendiente, fotografía original y revisión de duplicados. Las fuentes multimedia conservan autenticación y reserva de créditos. Véase [M01-source-fidelity.md](M01-source-fidelity.md) para el cambio y sus límites de verificación. La prueba real del vídeo del usuario sigue pendiente.
