import { PHOTO_MAX_BYTES, VIDEO_MAX_SECONDS } from './mediaLimits';

/** A five-minute mono WAV at 16 kHz stays below 10 MB, regardless of video bitrate. */
export function monoWav(samples: Float32Array, sampleRate = 16000): Blob {
  if (!samples.length || samples.length > sampleRate * VIDEO_MAX_SECONDS) throw new Error('El audio supera 5 minutos o está vacío.');
  const bytes = new ArrayBuffer(44 + samples.length * 2), view = new DataView(bytes);
  const word = (offset: number, text: string) => { for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i)); };
  word(0, 'RIFF'); view.setUint32(4, bytes.byteLength - 8, true); word(8, 'WAVE'); word(12, 'fmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true); view.setUint32(28, sampleRate * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  word(36, 'data'); view.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) { const value = Math.max(-1, Math.min(1, samples[i])); view.setInt16(44 + i * 2, value < 0 ? value * 32768 : value * 32767, true); }
  return new Blob([bytes], { type: 'audio/wav' });
}

export async function prepareVideoAudio(file: File,signal?:AbortSignal): Promise<Blob> {
  if(signal?.aborted)throw signal.reason;
  if (file.size <= PHOTO_MAX_BYTES) return file;
  const context = new AudioContext();
  const stop=()=>{void context.close().catch(()=>{});};signal?.addEventListener('abort',stop,{once:true});
  let decoded: AudioBuffer;
  try { decoded = await context.decodeAudioData(await file.arrayBuffer()); }
  finally { signal?.removeEventListener('abort',stop);await context.close().catch(()=>{}); }
  if(signal?.aborted)throw signal.reason;
  if (!Number.isFinite(decoded.duration) || decoded.duration <= 0 || decoded.duration > VIDEO_MAX_SECONDS) throw new Error('Selecciona un vídeo de hasta 5 minutos.');
  const renderer = new OfflineAudioContext(1, Math.ceil(decoded.duration * 16000), 16000);
  const source = renderer.createBufferSource(); source.buffer = decoded; source.connect(renderer.destination); source.start();
  const mono = await renderer.startRendering();
  return monoWav(mono.getChannelData(0));
}
