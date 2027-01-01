import type { DriverSeat, Language, Mood, MusicSource, NavigationApp, SpeedUnit } from '@/types';

export const LANGUAGE_NAMES: Record<Language, string> = {
  english: 'English',
  hindi: 'Hindi',
  gujarati: 'Gujarati',
  punjabi: 'Punjabi',
  spanish: 'Spanish',
  instrumental: 'Instrumental',
};

interface Option<T extends string> {
  value: T;
  label: string;
  detail?: string;
}

export const MOOD_OPTIONS: readonly Option<Mood>[] = [
  { value: 'chill', label: 'Chill', detail: 'The softer songs in each vibe' },
  { value: 'energetic', label: 'Energetic', detail: 'The livelier songs in each vibe' },
  { value: 'focus', label: 'Focus', detail: 'Even energy, more instrumentals' },
  { value: 'late-night', label: 'Late night cruise', detail: 'Low-key, with more instrumentals' },
];

export const MUSIC_SOURCE_OPTIONS: readonly Option<MusicSource>[] = [
  { value: 'both', label: 'Both', detail: 'Your songs first, free tracks to fill gaps' },
  { value: 'my-music', label: 'My music', detail: 'Only songs you add from this device' },
  { value: 'free-tracks', label: 'Free tracks', detail: 'Built-in instrumentals, ready to play' },
];

export const NAVIGATION_OPTIONS: readonly Option<NavigationApp>[] = [
  { value: 'google-maps', label: 'Google Maps' },
  { value: 'apple-maps', label: 'Apple Maps' },
];

export const SPEED_UNIT_OPTIONS: readonly Option<SpeedUnit>[] = [
  { value: 'kmh', label: 'km/h' },
  { value: 'mph', label: 'mph' },
];

export const DRIVER_SEAT_OPTIONS: readonly Option<DriverSeat>[] = [
  { value: 'left', label: 'Left seat' },
  { value: 'right', label: 'Right seat' },
];
