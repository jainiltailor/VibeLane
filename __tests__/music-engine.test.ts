import { MusicEngine } from '@/engine/music-engine';
import type { Deck, MusicSettings } from '@/engine/music-engine';
import type { RoadState, Track } from '@/types';

const LENGTH = 60;

/** A pretend audio player whose clock follows Jest's fake time. */
class FakeDeck implements Deck {
  onEnded: (() => void) | null = null;
  onInterrupted: (() => void) | null = null;
  url: string | null = null;
  volume = 1;
  private base = 0;
  private startedAt: number | null = null;

  unlock() {}
  async load(url: string) {
    if (url.includes('broken')) throw new Error('bad file');
    this.url = url;
    this.base = 0;
    this.startedAt = null;
  }
  async play() {
    this.startedAt = Date.now();
  }
  pause() {
    this.base = this.position();
    this.startedAt = null;
  }
  unload() {
    this.url = null;
    this.base = 0;
    this.startedAt = null;
  }
  setVolume(volume: number) {
    this.volume = volume;
  }
  seek(seconds: number) {
    this.base = seconds;
    if (this.startedAt !== null) this.startedAt = Date.now();
  }
  position() {
    return this.base + (this.startedAt === null ? 0 : (Date.now() - this.startedAt) / 1000);
  }
  duration() {
    return this.url ? LENGTH : null;
  }
  get playing() {
    return this.startedAt !== null;
  }
}

const make = (id: string, roadState: RoadState): Track => ({
  id,
  title: id,
  artist: '',
  origin: 'my-music',
  language: null,
  roadState,
  bpm: null,
  energy: null,
  durationSeconds: LENGTH,
});
const library = [
  make('calm-1', 'calm'), make('calm-2', 'calm'), make('calm-3', 'calm'),
  make('beat-1', 'beat'), make('beat-2', 'beat'), make('beat-3', 'beat'),
];
const settings: MusicSettings = {
  tracks: library,
  roadState: 'calm',
  preferences: { languages: [], mood: 'chill', musicSource: 'both' },
};

function setup(changes: Partial<MusicSettings> = {}, canFade = true) {
  const decks: [FakeDeck, FakeDeck] = [new FakeDeck(), new FakeDeck()];
  const released: string[] = [];
  const engine = new MusicEngine(
    {
      decks,
      canFade,
      getMedia: async (track) => ({ url: track.id, release: () => released.push(track.id) }),
      random: () => 0.5,
    },
    { ...settings, ...changes },
  );
  const wait = (seconds: number) => jest.advanceTimersByTimeAsync(seconds * 1000);
  return { engine, decks, released, wait, now: () => engine.getSnapshot() };
}

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

describe('MusicEngine', () => {
  it('lets the song finish when the road changes, then plays one that fits', async () => {
    const { engine, wait, now } = setup();
    engine.play();
    await wait(1);
    const first = now().current?.id;
    expect(first).toMatch(/^calm/);

    engine.updateSettings({ ...settings, roadState: 'beat' });
    await wait(40);
    expect(now().current?.id).toBe(first);
    expect(now().upNext?.id).toMatch(/^beat/);

    await wait(15);
    expect(now().current?.id).toMatch(/^beat/);
  });

  it('keeps the original vibe if the speed change was brief', async () => {
    const { engine, wait, now } = setup();
    engine.play();
    await wait(10);
    engine.updateSettings({ ...settings, roadState: 'beat' });
    await wait(5);
    engine.updateSettings(settings);
    await wait(45);
    expect(now().current?.id).toMatch(/^calm/);
  });

  it('crossfades with both songs playing, then stops the old one', async () => {
    const { engine, decks, released, wait, now } = setup();
    engine.play();
    await wait(1);
    const first = now().current?.id;
    await wait(56);
    expect(decks.map((deck) => deck.playing)).toEqual([true, true]);
    const power = decks.reduce((sum, deck) => sum + deck.volume ** 2, 0);
    expect(power).toBeCloseTo(1, 1);
    await wait(7);
    expect(decks.filter((deck) => deck.playing)).toHaveLength(1);
    expect(released).toContain(first);
  });

  it('plays back to back on one player where fading is impossible', async () => {
    const { engine, decks, wait, now } = setup({}, false);
    engine.play();
    await wait(1);
    const first = now().current?.id;
    await wait(LENGTH);
    expect(now().current?.id).toBe(first);
    decks[0].onEnded?.();
    await wait(0.1);
    expect(now().current?.id).not.toBe(first);
    expect(decks[1].playing).toBe(false);
  });

  it('skips and goes back', async () => {
    const { engine, wait, now } = setup();
    engine.play();
    await wait(1);
    const first = now().current?.id;
    engine.next();
    await wait(2);
    expect(now().current?.id).not.toBe(first);
    engine.previous();
    await wait(2);
    expect(now().current?.id).toBe(first);
  });

  it('only keeps the last of several quick skips', async () => {
    const { engine, decks, wait, now } = setup();
    engine.play();
    await wait(1);
    engine.next();
    engine.next();
    engine.next();
    await wait(3);
    expect(now().status).toBe('playing');
    expect(decks.filter((deck) => deck.playing)).toHaveLength(1);
  });

  it('pauses during a crossfade and resumes one song', async () => {
    const { engine, decks, wait, now } = setup();
    engine.play();
    await wait(56);
    engine.pause();
    expect(decks.some((deck) => deck.playing)).toBe(false);
    await wait(30);
    expect(now().status).toBe('paused');
    engine.play();
    await wait(1);
    expect(decks.filter((deck) => deck.playing)).toHaveLength(1);
    expect(now().status).toBe('playing');
  });

  it('skips files that will not play', async () => {
    const tracks = [make('broken-1', 'calm'), make('broken-2', 'calm'), make('good', 'beat')];
    const { engine, wait, now } = setup({ tracks });
    engine.play();
    await wait(1);
    expect(now().current?.id).toBe('good');
  });

  it('explains why nothing is playing', async () => {
    const empty = setup({ tracks: [] });
    empty.engine.play();
    await empty.wait(1);
    expect(empty.now()).toMatchObject({ status: 'idle', problem: 'no-music' });

    const broken = setup({ tracks: [make('broken', 'calm')] });
    broken.engine.play();
    await broken.wait(1);
    expect(broken.now()).toMatchObject({ status: 'idle', problem: 'cannot-play' });
  });

  it('repeats a single song rather than stopping', async () => {
    const { engine, wait, now } = setup({ tracks: [make('only', 'calm')] });
    engine.play();
    await wait(70);
    expect(now()).toMatchObject({ status: 'playing', current: { id: 'only' } });
  });

  it('pauses when something else takes over the audio', async () => {
    const { engine, decks, wait, now } = setup();
    engine.play();
    await wait(1);
    decks.find((deck) => deck.playing)?.onInterrupted?.();
    expect(now().status).toBe('paused');
  });
});
