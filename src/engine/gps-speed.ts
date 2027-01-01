export interface GpsFix {
  latitude: number;
  longitude: number;
  accuracyMetres: number;
  /** Metres per second from the GPS chip. Many browsers leave this empty. */
  speed: number | null;
  time: number;
}

const MPH_PER_MPS = 2.236936;
const EARTH_RADIUS_METRES = 6_371_000;
const WORST_ACCURACY_METRES = 100;
const MIN_GAP_MS = 3_000;
const MAX_GAP_MS = 30_000;
const FASTEST_BELIEVABLE_MPH = 160;

export function distanceMetres(a: GpsFix, b: GpsFix): number {
  const rad = Math.PI / 180;
  const dLat = (b.latitude - a.latitude) * rad;
  const dLon = (b.longitude - a.longitude) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_METRES * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Turns GPS fixes into mph. Returns null for a fix that can't be trusted or needs another to compare. */
export function createSpeedReader(): (fix: GpsFix) => number | null {
  let anchor: GpsFix | null = null;

  return (fix) => {
    if (fix.accuracyMetres > WORST_ACCURACY_METRES) return null;

    if (fix.speed !== null && Number.isFinite(fix.speed) && fix.speed >= 0) {
      anchor = fix;
      const mph = fix.speed * MPH_PER_MPS;
      return mph <= FASTEST_BELIEVABLE_MPH ? mph : null;
    }

    // No speed from the device, so use distance over time between two fixes.
    const previous = anchor;
    if (!previous || fix.time - previous.time > MAX_GAP_MS) {
      anchor = fix;
      return null;
    }
    const gap = fix.time - previous.time;
    if (gap < MIN_GAP_MS) return null;
    anchor = fix;
    const distance = distanceMetres(previous, fix);
    // Small movements while parked are just GPS drift.
    if (distance < Math.min(fix.accuracyMetres, 10)) return 0;
    const mph = (distance / (gap / 1000)) * MPH_PER_MPS;
    return mph <= FASTEST_BELIEVABLE_MPH ? mph : null;
  };
}
