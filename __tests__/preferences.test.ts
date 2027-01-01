import { detectRegion } from '@/constants/regions';
import { defaultPreferences, parsePreferences } from '@/storage/preferences';
import type { UserPreferences } from '@/types';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const inIndia = detectRegion('Asia/Kolkata');
const inUk = detectRegion('Europe/London');

describe('defaultPreferences', () => {
  it('starts in km/h in India and mph in the UK', () => {
    expect(defaultPreferences(inIndia)).toMatchObject({ region: 'india', speedUnit: 'kmh' });
    expect(defaultPreferences(inUk)).toMatchObject({ region: 'uk', speedUnit: 'mph' });
  });
});

describe('parsePreferences', () => {
  it('uses defaults on first launch', () => {
    expect(parsePreferences(null, inUk)).toEqual(defaultPreferences(inUk));
  });

  it.each(['not json', '[]', 'null', '42'])('uses defaults for damaged data: %s', (json) => {
    expect(parsePreferences(json, inUk)).toEqual(defaultPreferences(inUk));
  });

  it('returns saved choices unchanged, even in another country', () => {
    const saved: UserPreferences = {
      region: 'india',
      speedUnit: 'mph',
      driverSeat: 'left',
      ignoredRegion: 'uk',
      languages: ['hindi', 'gujarati'],
      mood: 'late-night',
      musicSource: 'my-music',
      navigationApp: 'apple-maps',
      onboardingComplete: true,
    };
    expect(parsePreferences(JSON.stringify(saved), inUk)).toEqual(saved);
  });

  it('keeps valid fields and replaces invalid ones', () => {
    const json = JSON.stringify({ region: 'india', languages: ['punjabi', 'klingon'], mood: 'angry' });
    expect(parsePreferences(json, inUk)).toEqual({
      ...defaultPreferences(inUk),
      region: 'india',
      speedUnit: 'kmh',
      languages: ['punjabi'],
    });
  });
});
