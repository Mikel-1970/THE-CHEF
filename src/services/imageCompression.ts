/** Compress only new writes. Reads and existing cloud objects are never rewritten. */
export async function compressRecipePhoto(blob: Blob, thumbnail = false): Promise<Blob> {
 const source = URL.createObjectURL(blob);
 const image = new Image();
 try {
  image.src = source;
  await image.decode();
  if (!image.naturalWidth || !image.naturalHeight) throw Error('La fotografía no se ha podido abrir.');
  const maxSide = thumbnail ? 384 : 1024;
  const scale = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  try {
   const context = canvas.getContext('2d');
   if (!context) throw Error('No se ha podido preparar la fotografía.');
   context.drawImage(image, 0, 0, canvas.width, canvas.height);
   const encoded = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(value => value?.size ? resolve(value) : reject(Error('No se ha podido comprimir la fotografía.')), 'image/webp', .78);
   });
   // Some engines fall back to PNG. Keep the actual MIME type for Storage.
   if (!['image/webp', 'image/jpeg', 'image/png'].includes(encoded.type)) throw Error('Formato de fotografía no válido.');
   // Do not inflate already compact images that are within the size limit.
   return scale === 1 && encoded.size >= blob.size ? blob : encoded;
  } finally { canvas.width = canvas.height = 0; }
 } finally { URL.revokeObjectURL(source); }
}
