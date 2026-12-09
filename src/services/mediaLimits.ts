export const PHOTO_MAX_BYTES = 20 * 1024 * 1024;
export const VIDEO_MAX_BYTES = 100 * 1024 * 1024;
export const VIDEO_MAX_SECONDS = 300;
export function assertMediaSize(file: Pick<File, 'type' | 'size'>) {
  const video = file.type.startsWith('video/');
  if (file.size > (video ? VIDEO_MAX_BYTES : PHOTO_MAX_BYTES)) {
    throw new Error(video ? 'El vídeo supera 100 MB.' : 'La fotografía supera 20 MB.');
  }
}
