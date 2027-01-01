import { speedRangeLabel, toDisplaySpeed, toMph } from '@/constants/road-states';

describe('speed display', () => {
  it('converts between mph and km/h', () => {
    expect(toDisplaySpeed(45, 'mph')).toBe(45);
    expect(toDisplaySpeed(45, 'kmh')).toBe(72);
    expect(toDisplaySpeed(toMph(60, 'kmh'), 'kmh')).toBe(60);
  });

  it('uses round local numbers in each region', () => {
    expect(speedRangeLabel('calm', 'india', 'kmh')).toBe('Under 20 km/h');
    expect(speedRangeLabel('beat', 'india', 'kmh')).toBe('Over 60 km/h');
    expect(speedRangeLabel('groove', 'uk', 'mph')).toBe('15 to 45 mph');
    expect(speedRangeLabel('groove', 'europe', 'kmh')).toBe('25 to 70 km/h');
  });

  it('converts when the driver prefers the other unit', () => {
    expect(speedRangeLabel('beat', 'india', 'mph')).toBe('Over 37 mph');
  });
});
