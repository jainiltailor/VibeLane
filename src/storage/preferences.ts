import AsyncStorage from '@react-native-async-storage/async-storage';

import { detectCurrentRegion, REGION_IDS, REGIONS } from '@/constants/regions';
import type { DetectedRegion } from '@/constants/regions';
import type { Language, UserPreferences } from '@/types';

const STORAGE_KEY = 'vibelane.preferences.v1';

const LANGUAGES = ['english', 'hindi', 'gujarati', 'punjabi', 'spanish', 'instrumental'] as const;
const MOODS = ['chill', 'energetic', 'focus', 'late-night'] as const;
const MUSIC_SOURCES = ['my-music', 'free-tracks', 'both'] as const;
const NAVIGATION_APPS = ['google-maps', 'apple-maps'] as const;
const SPEED_UNITS = ['mph', 'kmh'] as const;

const DRIVER_SEATS = ['left', 'right'] as const;

/** First-launch choices, based on where the device appears to be. */
export function defaultPreferences(detected: DetectedRegion): UserPreferences {
  const region = REGIONS[detected.region];
  return {
    region: detected.region,
    speedUnit: region.speedUnit,
    driverSeat: detected.driverSeat,
    ignoredRegion: null,
    languages: [...region.defaultLanguages],
    mood: 'chill',
    musicSource: 'both',
    navigationApp: 'google-maps',
    onboardingComplete: false,
  };
}

function oneOf<T extends string>(allowed: readonly T[], value: unknown, fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

/** Stored data can be old, edited or damaged, so each field is checked on its own. */
export function parsePreferences(json: string | null, detected: DetectedRegion): UserPreferences {
  const defaults = defaultPreferences(detected);
  let data: Record<string, unknown> = {};
  try {
    const parsed: unknown = JSON.parse(json ?? '{}');
    if (parsed !== null && typeof parsed === 'object') data = parsed as Record<string, unknown>;
  } catch {
    return defaults;
  }

  const region = oneOf(REGION_IDS, data.region, defaults.region);
  const languages: Language[] | null = Array.isArray(data.languages)
    ? LANGUAGES.filter((language) => (data.languages as unknown[]).includes(language))
    : null;

  return {
    region,
    speedUnit: oneOf(SPEED_UNITS, data.speedUnit, REGIONS[region].speedUnit),
    driverSeat: oneOf(DRIVER_SEATS, data.driverSeat, defaults.driverSeat),
    ignoredRegion: REGION_IDS.find((id) => id === data.ignoredRegion) ?? null,
    languages: languages ?? defaults.languages,
    mood: oneOf(MOODS, data.mood, defaults.mood),
    musicSource: oneOf(MUSIC_SOURCES, data.musicSource, defaults.musicSource),
    navigationApp: oneOf(NAVIGATION_APPS, data.navigationApp, defaults.navigationApp),
    onboardingComplete: data.onboardingComplete === true,
  };
}

export async function loadPreferences(): Promise<UserPreferences> {
  const detected = detectCurrentRegion();
  try {
    return parsePreferences(await AsyncStorage.getItem(STORAGE_KEY), detected);
  } catch {
    // Storage can be blocked, for example by strict browser privacy settings.
    return defaultPreferences(detected);
  }
}

/** Resolves to false if the browser or device refused to save. */
export async function savePreferences(preferences: UserPreferences): Promise<boolean> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
    return true;
  } catch {
    return false;
  }
}
