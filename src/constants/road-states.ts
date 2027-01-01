import { REGIONS } from '@/constants/regions';
import type { RegionId, RoadState, SpeedUnit } from '@/types';

const KMH_PER_MPH = 1.609344;

export const ROAD_STATES: readonly RoadState[] = ['calm', 'groove', 'beat'];

export const ROAD_STATE_INFO: Record<RoadState, { name: string; music: string }> = {
  calm: { name: 'Calm', music: 'Soft, acoustic and lo-fi' },
  groove: { name: 'Groove', music: 'Balanced, mid-tempo' },
  beat: { name: 'Beat', music: 'Upbeat, with a strong rhythm' },
};

export function roadName(state: RoadState, region: RegionId): string {
  if (state === 'calm') return 'Heavy traffic';
  return state === 'groove' ? 'Steady flow' : REGIONS[region].openRoad;
}

export function toMph(speed: number, unit: SpeedUnit): number {
  return unit === 'kmh' ? speed / KMH_PER_MPH : speed;
}

export function toDisplaySpeed(mph: number, unit: SpeedUnit): number {
  return Math.round(unit === 'kmh' ? mph * KMH_PER_MPH : mph);
}

export function unitLabel(unit: SpeedUnit): string {
  return unit === 'kmh' ? 'km/h' : 'mph';
}

/** Speeds in mph: below `calmBelow` is heavy traffic, above `beatAbove` is open road. */
export interface SpeedBands {
  calmBelow: number;
  beatAbove: number;
}

export function speedBands(region: RegionId): SpeedBands {
  const { calmBelow, beatAbove, speedUnit } = REGIONS[region];
  return { calmBelow: toMph(calmBelow, speedUnit), beatAbove: toMph(beatAbove, speedUnit) };
}

export function speedRangeLabel(state: RoadState, region: RegionId, unit: SpeedUnit): string {
  const bands = speedBands(region);
  const low = toDisplaySpeed(bands.calmBelow, unit);
  const high = toDisplaySpeed(bands.beatAbove, unit);
  const label = unitLabel(unit);
  switch (state) {
    case 'calm':
      return `Under ${low} ${label}`;
    case 'groove':
      return `${low} to ${high} ${label}`;
    case 'beat':
      return `Over ${high} ${label}`;
  }
}
