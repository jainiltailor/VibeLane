import type { Mood, RoadState, Track, UserPreferences } from '@/types';

interface PickOptions {
  tracks: readonly Track[];
  roadState: RoadState;
  preferences: Pick<UserPreferences, 'languages' | 'mood' | 'musicSource'>;
  /** Ids played lately, newest first. */
  recent?: readonly string[];
  /** Ids that must not be picked, such as the current song or files that failed. */
  exclude?: ReadonlySet<string>;
  random?: () => number;
}

/** Where in a vibe's softest (0) to liveliest (1) range each mood likes to sit. */
const MOOD_TARGET: Record<Mood, number> = {
  chill: 0.25,
  energetic: 0.9,
  focus: 0.5,
  'late-night': 0.15,
};

function bySource(tracks: readonly Track[], source: UserPreferences['musicSource']): Track[] {
  return source === 'both' ? [...tracks] : tracks.filter((track) => track.origin === source);
}

function longestAgo(tracks: readonly Track[], recent: readonly string[]): Track[] | undefined {
  const [oldest] = [...tracks].sort((a, b) => recent.indexOf(b.id) - recent.indexOf(a.id));
  return oldest && [oldest];
}

/** True if at least one track can be played with the chosen music source. */
export function hasPlayableTrack(
  tracks: readonly Track[],
  source: UserPreferences['musicSource'],
): boolean {
  return bySource(tracks, source).length > 0;
}

/**
 * Chooses a song for the road. The vibe comes first because it is about how the drive feels,
 * then the driver's own songs and languages, then songs not played lately.
 */
export function pickTrack({
  tracks,
  roadState,
  preferences,
  recent = [],
  exclude = new Set(),
  random = Math.random,
}: PickOptions): Track | null {
  const { languages, mood, musicSource } = preferences;
  const pool = bySource(tracks, musicSource).filter((track) => !exclude.has(track.id));

  const suitsRoad = (track: Track) => track.roadState === roadState;
  const suitsLanguage = (track: Track) =>
    languages.length === 0 || track.language === null || languages.includes(track.language);
  const isOwn = (track: Track) => track.origin === 'my-music';

  const suited = pool.filter(suitsRoad);
  const groups = [
    suited.filter((track) => suitsLanguage(track) && isOwn(track)),
    suited.filter(suitsLanguage),
    suited,
  ];
  const isFresh = (track: Track) => !recent.includes(track.id);
  const candidates =
    groups.map((group) => group.filter(isFresh)).find((group) => group.length > 0) ??
    // Repeating the song heard longest ago beats playing one that doesn't suit the road.
    longestAgo(suited, recent) ??
    [pool.filter((track) => track.roadState === 'groove'), pool].find((group) => group.length > 0);
  if (!candidates) return null;

  const ranked = [...candidates].sort((a, b) => (a.energy ?? 0.5) - (b.energy ?? 0.5));
  const weights = ranked.map((track, index) => {
    const position = ranked.length === 1 ? 0.5 : index / (ranked.length - 1);
    const fit = 1 / (0.2 + Math.abs(position - MOOD_TARGET[mood]));
    const likesInstrumental = mood === 'focus' || mood === 'late-night';
    return likesInstrumental && track.language === 'instrumental' ? fit * 2 : fit;
  });

  let point = random() * weights.reduce((sum, weight) => sum + weight, 0);
  const index = weights.findIndex((weight) => (point -= weight) < 0);
  return ranked[index === -1 ? ranked.length - 1 : index] ?? null;
}
