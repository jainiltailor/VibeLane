import type { GpsFix } from '@/engine/gps-speed';

/**
 * Watches the browser's GPS. Uses the browser directly because expo-location's web version
 * doesn't ask for high accuracy or report errors. Returns a function that stops watching.
 */
export function watchGps(
  onFix: (fix: GpsFix) => void,
  onError: (reason: 'denied' | 'unavailable' | 'waiting') => void,
): () => void {
  if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
    onError('unavailable');
    return () => {};
  }
  const id = navigator.geolocation.watchPosition(
    ({ coords, timestamp }) =>
      onFix({
        latitude: coords.latitude,
        longitude: coords.longitude,
        accuracyMetres: coords.accuracy,
        speed: coords.speed,
        time: timestamp,
      }),
    // A lost signal, such as in a tunnel, is temporary. The browser keeps trying.
    (error) => onError(error.code === error.PERMISSION_DENIED ? 'denied' : 'waiting'),
    { enableHighAccuracy: true, maximumAge: 1_000, timeout: 15_000 },
  );
  return () => navigator.geolocation.clearWatch(id);
}

/** True on phones and tablets, which usually have real GPS. */
export function isHandheld(): boolean {
  return typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
}
