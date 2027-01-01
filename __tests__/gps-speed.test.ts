import { createSpeedReader } from '@/engine/gps-speed';
import type { GpsFix } from '@/engine/gps-speed';

const METRES_PER_DEGREE = 111_195;
const fix = (metresNorth: number, seconds: number, extra: Partial<GpsFix> = {}): GpsFix => ({
  latitude: 52.95 + metresNorth / METRES_PER_DEGREE,
  longitude: -1.15,
  accuracyMetres: 5,
  speed: null,
  time: seconds * 1000,
  ...extra,
});

describe('createSpeedReader', () => {
  it('uses the device speed when there is one', () => {
    expect(createSpeedReader()(fix(0, 0, { speed: 10 }))).toBeCloseTo(22.4, 1);
  });

  it('works out speed from distance when the device gives none', () => {
    const read = createSpeedReader();
    expect(read(fix(0, 0))).toBeNull();
    expect(read(fix(20, 1))).toBeNull();
    expect(read(fix(80, 4))).toBeCloseTo(44.7, 0);
  });

  it('treats drift while parked as zero', () => {
    const read = createSpeedReader();
    read(fix(0, 0, { accuracyMetres: 20 }));
    expect(read(fix(6, 4, { accuracyMetres: 20 }))).toBe(0);
  });

  it('ignores poor fixes and impossible jumps', () => {
    const read = createSpeedReader();
    expect(read(fix(0, 0, { accuracyMetres: 500, speed: 10 }))).toBeNull();
    read(fix(0, 1));
    expect(read(fix(5000, 5))).toBeNull();
  });
});
