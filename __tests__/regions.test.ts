import { detectRegion, settingsForRegion } from '@/constants/regions';

describe('detectRegion', () => {
  it.each([
    ['Asia/Kolkata', 'india', 'right'],
    ['Asia/Calcutta', 'india', 'right'],
    ['Europe/London', 'uk', 'right'],
    ['America/New_York', 'us', 'left'],
    ['America/Indiana/Knox', 'us', 'left'],
    ['Europe/Berlin', 'europe', 'left'],
    ['Europe/Dublin', 'europe', 'right'],
    ['Australia/Sydney', 'other', 'right'],
    ['America/Toronto', 'other', 'left'],
    ['', 'other', 'left'],
  ])('%s is %s, driver on the %s', (zone, region, driverSeat) => {
    expect(detectRegion(zone)).toEqual({ region, driverSeat });
  });
});

describe('settingsForRegion', () => {
  const inUk = detectRegion('Europe/London');

  it('switches the unit and seat with the region', () => {
    expect(settingsForRegion('india', inUk)).toMatchObject({ speedUnit: 'kmh', driverSeat: 'right' });
    expect(settingsForRegion('us', inUk)).toMatchObject({ speedUnit: 'mph', driverSeat: 'left' });
  });

  it('does not suggest the detected region after the driver picks another', () => {
    expect(settingsForRegion('india', inUk).ignoredRegion).toBe('uk');
    expect(settingsForRegion('uk', inUk).ignoredRegion).toBeNull();
  });
});
