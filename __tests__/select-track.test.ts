import { pickTrack } from '@/engine/select-track';
import type { Track, UserPreferences } from '@/types';

const make = (id: string, changes: Partial<Track> = {}): Track => ({
  id,
  title: id,
  artist: '',
  origin: 'my-music',
  language: 'hindi',
  roadState: 'calm',
  bpm: null,
  energy: null,
  durationSeconds: 200,
  ...changes,
});
type Prefs = Pick<UserPreferences, 'languages' | 'mood' | 'musicSource'>;
const preferences: Prefs = { languages: ['hindi'], mood: 'chill', musicSource: 'both' };

describe('pickTrack', () => {
  it('puts the vibe ahead of language', () => {
    const tracks = [make('hindi-beat', { roadState: 'beat' }), make('spanish-calm', { language: 'spanish' })];
    expect(pickTrack({ tracks, roadState: 'calm', preferences })?.id).toBe('spanish-calm');
  });

  it('prefers the driver’s own songs over free tracks', () => {
    const tracks = [make('free', { origin: 'free-tracks', language: 'instrumental' }), make('own')];
    for (const random of [() => 0, () => 0.999]) {
      expect(pickTrack({ tracks, roadState: 'calm', preferences, random })?.id).toBe('own');
    }
  });

  it('respects the chosen source, even if that leaves nothing', () => {
    const tracks = [make('free', { origin: 'free-tracks' })];
    const own: Prefs = { ...preferences, musicSource: 'my-music' };
    expect(pickTrack({ tracks, roadState: 'calm', preferences: own })).toBeNull();
  });

  it('avoids recent songs, but repeats rather than going silent', () => {
    const tracks = [make('a'), make('b')];
    expect(pickTrack({ tracks, roadState: 'calm', preferences, recent: ['a'] })?.id).toBe('b');
    expect(pickTrack({ tracks, roadState: 'calm', preferences, recent: ['a', 'b'] })).not.toBeNull();
  });

  it('repeats the calm song heard longest ago rather than playing a loud one in traffic', () => {
    const tracks = [make('calm-1'), make('calm-2'), make('loud', { roadState: 'beat' })];
    const picked = pickTrack({ tracks, roadState: 'calm', preferences, recent: ['calm-1', 'calm-2'] });
    expect(picked?.id).toBe('calm-2');
  });

  it('plays unlabelled songs for any language', () => {
    const tracks = [make('unknown', { language: null })];
    expect(pickTrack({ tracks, roadState: 'calm', preferences })?.id).toBe('unknown');
  });

  it('leans towards livelier songs when the mood is energetic', () => {
    const tracks = Array.from({ length: 10 }, (_, i) => make(`${i}`, { energy: i / 10 }));
    const average = (mood: Prefs['mood']) => {
      let total = 0;
      for (let i = 0; i < 100; i++) {
        const random = () => i / 100;
        total += pickTrack({ tracks, roadState: 'calm', preferences: { ...preferences, mood }, random })?.energy ?? 0;
      }
      return total / 100;
    };
    expect(average('energetic')).toBeGreaterThan(average('chill') + 0.1);
  });
});
