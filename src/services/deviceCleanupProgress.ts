export type DeviceCleanupProgress = { phase: 'working' | 'error'; message: string } | null;
let progress: DeviceCleanupProgress = null;
export const getDeviceCleanupProgress = () => progress;
export function setDeviceCleanupProgress(value: DeviceCleanupProgress) {
  progress = value;
  window.dispatchEvent(new Event('alm:device-cleanup-progress'));
}
