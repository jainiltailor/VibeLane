import { speedBands } from '@/constants/road-states';
import {
  advanceTraffic,
  DRIVING_TIMING,
  INITIAL_TRAFFIC,
  pendingChange,
  SIMULATOR_TIMING,
} from '@/engine/traffic';
import type { TrafficEngineState } from '@/engine/traffic';

const uk = speedBands('uk');
const start = 1_000_000;

/** Drives at each speed for a number of seconds, one reading a second. */
function drive(legs: [mph: number, seconds: number][], from: TrafficEngineState = INITIAL_TRAFFIC) {
  let state = from;
  let now = state.lastSampleAt || start;
  for (const [mph, seconds] of legs) {
    for (let i = 0; i < seconds; i++) {
      now += 1000;
      state = advanceTraffic(state, mph, now, uk, DRIVING_TIMING);
    }
  }
  return state;
}

describe('advanceTraffic', () => {
  it.each([[5, 'calm'], [30, 'groove'], [60, 'beat']])('reads %d mph as %s straight away', (mph, expected) => {
    expect(drive([[mph, 1]]).roadState).toBe(expected);
  });

  it('needs high speed to last before switching to beat', () => {
    expect(drive([[30, 5], [60, 12]]).roadState).toBe('groove');
    expect(drive([[30, 5], [60, 40]]).roadState).toBe('beat');
  });

  it('ignores a short slowdown on an open road', () => {
    expect(drive([[65, 30], [10, 8], [65, 30]]).roadState).toBe('beat');
  });

  it('does not flip when the speed hovers on a boundary', () => {
    const legs = Array.from({ length: 40 }, (_, i): [number, number] => [i % 2 ? 46 : 44, 4]);
    expect(drive(legs, drive([[60, 30]])).roadState).toBe('beat');
  });

  it('treats repeated stops as traffic even at moderate speed between them', () => {
    expect(drive([[25, 20], [0, 4], [25, 15], [0, 4], [25, 30]]).roadState).toBe('calm');
  });

  it('forgets stops once the road opens up', () => {
    expect(drive([[25, 20], [0, 4], [25, 15], [0, 4], [60, 60]]).roadState).toBe('beat');
  });

  it('uses each region’s own bands', () => {
    const mph = 40; // 64 km/h
    const read = (region: 'india' | 'europe') =>
      advanceTraffic(INITIAL_TRAFFIC, mph, start, speedBands(region), DRIVING_TIMING).roadState;
    expect(read('india')).toBe('beat');
    expect(read('europe')).toBe('groove');
  });

  it('counts down to a pending change', () => {
    let state = advanceTraffic(INITIAL_TRAFFIC, 30, start, uk, SIMULATOR_TIMING);
    state = advanceTraffic(state, 200, start + 1000, uk, SIMULATOR_TIMING);
    expect(pendingChange(state, SIMULATOR_TIMING)).toEqual({ state: 'beat', seconds: 3 });
  });
});
