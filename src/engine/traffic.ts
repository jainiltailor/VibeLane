import type { SpeedBands } from '@/constants/road-states';
import type { RoadState } from '@/types';

export interface TrafficTiming {
  /** How long a new speed must hold before the road state changes, in milliseconds. */
  hold: Record<RoadState, number>;
  /** Evens out jumpy readings. 0 turns it off. */
  smoothingMs: number;
}

export const DRIVING_TIMING: TrafficTiming = {
  hold: { calm: 20_000, groove: 10_000, beat: 20_000 },
  smoothingMs: 4_000,
};
/** Short, so switching is quick to try out. */
export const SIMULATOR_TIMING: TrafficTiming = {
  hold: { calm: 3_000, groove: 3_000, beat: 3_000 },
  smoothingMs: 0,
};

/** Extra speed needed to leave a state, so sitting on a boundary doesn't flip back and forth. */
const MARGIN_MPH = 2;
const STOPPED_MPH = 2;
/** The car must get above this before another stop counts. */
const MOVING_MPH = 5;
const STOP_MEMORY_MS = 120_000;
const STOPS_FOR_TRAFFIC = 2;

export interface TrafficEngineState {
  /** Null until the first speed arrives. */
  roadState: RoadState | null;
  candidate: RoadState | null;
  candidateSince: number;
  smoothedMph: number;
  lastSampleAt: number;
  moving: boolean;
  /** Times the car came to a stop recently. */
  stops: readonly number[];
}

export const INITIAL_TRAFFIC: TrafficEngineState = {
  roadState: null,
  candidate: null,
  candidateSince: 0,
  smoothedMph: 0,
  lastSampleAt: 0,
  moving: false,
  stops: [],
};

function classify(mph: number, bands: SpeedBands, current: RoadState | null): RoadState {
  const calmBelow = bands.calmBelow + (current === 'calm' ? MARGIN_MPH : 0);
  const beatAbove = bands.beatAbove - (current === 'beat' ? MARGIN_MPH : 0);
  if (mph < calmBelow) return 'calm';
  return mph > beatAbove ? 'beat' : 'groove';
}

/** Takes one speed reading and returns the next state. Call it about once a second. */
export function advanceTraffic(
  state: TrafficEngineState,
  speedMph: number,
  now: number,
  bands: SpeedBands,
  timing: TrafficTiming,
): TrafficEngineState {
  const first = state.roadState === null;
  const elapsed = Math.max(0, now - state.lastSampleAt);
  const weight = first || timing.smoothingMs === 0 ? 1 : 1 - Math.exp(-elapsed / timing.smoothingMs);
  const smoothedMph = state.smoothedMph + (speedMph - state.smoothedMph) * weight;

  const stoppedNow = state.moving && speedMph < STOPPED_MPH;
  const moving = stoppedNow ? false : state.moving || speedMph > MOVING_MPH;
  const stops = [...state.stops, ...(stoppedNow ? [now] : [])].filter(
    (time) => now - time <= STOP_MEMORY_MS,
  );

  // Repeated stops mean traffic, even if the car briefly speeds up in between.
  const midBand = (bands.calmBelow + bands.beatAbove) / 2;
  const stopAndGo = stops.length >= STOPS_FOR_TRAFFIC && smoothedMph < midBand;
  const target = stopAndGo ? 'calm' : classify(smoothedMph, bands, state.roadState);

  const next = { smoothedMph, lastSampleAt: now, moving, stops };
  if (state.roadState === null || target === state.roadState) {
    return { ...next, roadState: target, candidate: null, candidateSince: now };
  }
  const candidateSince = state.candidate === target ? state.candidateSince : now;
  if (now - candidateSince >= timing.hold[target]) {
    return { ...next, roadState: target, candidate: null, candidateSince: now };
  }
  return { ...next, roadState: state.roadState, candidate: target, candidateSince };
}

/** The change that is building up, for showing a countdown. */
export function pendingChange(
  state: TrafficEngineState,
  timing: TrafficTiming,
): { state: RoadState; seconds: number } | null {
  if (!state.candidate) return null;
  const remaining = timing.hold[state.candidate] - (state.lastSampleAt - state.candidateSince);
  return { state: state.candidate, seconds: Math.max(1, Math.ceil(remaining / 1000)) };
}
