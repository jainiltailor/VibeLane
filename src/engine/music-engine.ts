import { hasPlayableTrack, pickTrack } from '@/engine/select-track';
import type { RoadState, Track, UserPreferences } from '@/types';

/** One audio player. Two of them make a crossfade possible. */
export interface Deck {
  /** Called inside a tap so the browser allows later playback without one. */
  unlock(): void;
  load(url: string): Promise<void>;
  play(): Promise<void>;
  pause(): void;
  unload(): void;
  setVolume(volume: number): void;
  seek(seconds: number): void;
  position(): number;
  duration(): number | null;
  onEnded: (() => void) | null;
  /** Something outside the app paused the audio, such as a phone call. */
  onInterrupted: (() => void) | null;
}

export interface TrackMedia {
  url: string;
  release: () => void;
}

export interface MusicSnapshot {
  status: 'idle' | 'loading' | 'playing' | 'paused';
  current: Track | null;
  upNext: Track | null;
  positionSeconds: number;
  durationSeconds: number | null;
  problem: 'no-music' | 'cannot-play' | 'tap-to-play' | null;
}

export interface MusicSettings {
  tracks: readonly Track[];
  roadState: RoadState;
  preferences: Pick<UserPreferences, 'languages' | 'mood' | 'musicSource'>;
}

interface EngineOptions {
  decks: readonly [Deck, Deck];
  getMedia: (track: Track) => Promise<TrackMedia>;
  /** False where the browser ignores volume, as on iPhone. Songs then play back to back. */
  canFade: boolean;
  random?: () => number;
}

const TICK_MS = 250;
const SONG_FADE_SECONDS = 6;
const SKIP_FADE_SECONDS = 1.5;
/** Pressing "previous" after this restarts the song instead. */
const RESTART_AFTER_SECONDS = 4;
const MAX_ATTEMPTS = 5;
const MAX_RECENT = 30;

/**
 * Plays music that suits the road. A change of road state only changes which song comes next:
 * the current song always finishes, unless the driver skips it.
 */
export class MusicEngine {
  private snapshot: MusicSnapshot = {
    status: 'idle',
    current: null,
    upNext: null,
    positionSeconds: 0,
    durationSeconds: null,
    problem: null,
  };
  private listeners = new Set<() => void>();
  private active = 0;
  /** Changes whenever a newer request replaces an older one that is still loading. */
  private request = 0;
  private changing = false;
  private fade: { startedAt: number; seconds: number; outgoing: Deck } | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private release = new Map<Deck, () => void>();
  private history: Track[] = [];
  private recent: string[] = [];
  private failed = new Set<string>();

  constructor(
    private options: EngineOptions,
    private settings: MusicSettings,
  ) {
    for (const deck of options.decks) {
      deck.onEnded = () => {
        if (deck === this.deck && !this.changing) void this.changeTo(this.snapshot.upNext, 0);
      };
      deck.onInterrupted = () => {
        if (deck === this.deck && this.snapshot.status === 'playing') this.pause();
      };
    }
  }

  getSnapshot = (): MusicSnapshot => this.snapshot;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  updateSettings(settings: MusicSettings): void {
    const previous = this.settings;
    this.settings = settings;
    if (settings.tracks !== previous.tracks) this.failed.clear();
    if (this.snapshot.current) this.update({ upNext: this.keepOrPickNext(previous) });
    if (
      this.snapshot.problem === 'no-music' &&
      hasPlayableTrack(settings.tracks, settings.preferences.musicSource)
    ) {
      this.update({ problem: null });
    }
  }

  /** Call from a tap. */
  play = (): void => {
    if (this.snapshot.status === 'playing' || this.snapshot.status === 'loading') return;
    if (this.snapshot.status === 'paused') {
      const { deck } = this;
      this.update({ status: 'playing', problem: null });
      this.startTimer();
      deck.play().catch(() => {
        if (deck === this.deck) this.stopAt('paused', 'tap-to-play');
      });
      return;
    }
    // A spare player that is never used would confuse the lock screen on iPhone.
    for (const deck of this.options.canFade ? this.options.decks : [this.deck]) deck.unlock();
    this.failed.clear();
    void this.changeTo(this.pick(), 0);
  };

  pause = (): void => {
    this.request++;
    this.changing = false;
    this.endFade();
    this.deck.pause();
    this.stopAt(this.snapshot.current ? 'paused' : 'idle', null);
  };

  toggle = (): void => {
    if (this.snapshot.status === 'playing' || this.snapshot.status === 'loading') this.pause();
    else this.play();
  };

  next = (): void => {
    if (!this.snapshot.current) return this.play();
    void this.changeTo(this.snapshot.upNext ?? this.pick(), SKIP_FADE_SECONDS);
  };

  previous = (): void => {
    const { current } = this.snapshot;
    if (!current) return;
    const earlier = this.history.at(-1);
    if (!earlier || this.deck.position() > RESTART_AFTER_SECONDS) {
      this.deck.seek(0);
      this.update({ positionSeconds: 0 });
      return;
    }
    this.history.pop();
    void this.changeTo(earlier, SKIP_FADE_SECONDS, false);
  };

  destroy(): void {
    this.request++;
    this.stopTimer();
    for (const deck of this.options.decks) this.clear(deck);
    this.listeners.clear();
  }

  private get deck(): Deck {
    return this.options.decks[this.active] as Deck;
  }

  private update(changes: Partial<MusicSnapshot>): void {
    this.snapshot = { ...this.snapshot, ...changes };
    for (const listener of this.listeners) listener();
  }

  private stopAt(status: 'idle' | 'paused', problem: MusicSnapshot['problem']): void {
    this.stopTimer();
    this.update({ status, problem });
  }

  private pick(current: Track | null = this.snapshot.current): Track | null {
    const exclude = new Set(this.failed);
    if (current) exclude.add(current.id);
    const picked = pickTrack({
      ...this.settings,
      // Remember up to half the collection, so small ones can still rotate.
      recent: this.recent.slice(0, Math.min(MAX_RECENT, Math.floor(this.settings.tracks.length / 2))),
      exclude,
      random: this.options.random,
    });
    if (picked) return picked;
    // With a single song, playing it again beats silence.
    const stillThere = this.settings.tracks.some((track) => track.id === current?.id);
    return stillThere && current && !this.failed.has(current.id) ? current : null;
  }

  private keepOrPickNext(previous: MusicSettings): Track | null {
    const { upNext } = this.snapshot;
    const { tracks, roadState, preferences } = this.settings;
    if (!upNext || roadState !== previous.roadState || preferences !== previous.preferences) {
      return this.pick();
    }
    return tracks === previous.tracks ? upNext : this.pick();
  }

  /** Loads a song and moves to it, trying others if it won't play. */
  private async changeTo(track: Track | null, fadeSeconds: number, remember = true): Promise<void> {
    const request = ++this.request;
    this.changing = true;
    this.endFade();
    if (!this.snapshot.current) this.update({ status: 'loading', problem: null });

    let choice = track ?? this.pick();
    for (let attempt = 0; choice && attempt < MAX_ATTEMPTS; attempt++) {
      const outcome = await this.tryTrack(choice, fadeSeconds, remember, request);
      if (outcome !== 'failed') return;
      this.failed.add(choice.id);
      choice = this.pick();
    }
    if (request !== this.request) return;
    this.changing = false;
    // A manual skip that found nothing else to play shouldn't stop the song that is on.
    if (this.snapshot.status === 'playing' && !this.hasEnded()) return;
    this.clear(this.deck);
    this.update({ current: null, upNext: null, positionSeconds: 0, durationSeconds: null });
    this.stopAt('idle', this.failed.size > 0 ? 'cannot-play' : 'no-music');
  }

  private async tryTrack(
    track: Track,
    fadeSeconds: number,
    remember: boolean,
    request: number,
  ): Promise<'done' | 'failed' | 'replaced'> {
    const { decks, canFade, getMedia } = this.options;
    const outgoing = this.deck;
    // Without fading there is no overlap, so one player is enough and is safest in the background.
    const incoming = canFade ? (decks[1 - this.active] as Deck) : outgoing;
    const overlap = canFade && fadeSeconds > 0 && this.snapshot.status === 'playing';

    try {
      const media = await getMedia(track);
      if (request !== this.request) {
        media.release();
        return 'replaced';
      }
      this.clear(incoming);
      this.release.set(incoming, media.release);
      await incoming.load(media.url);
      if (request !== this.request) return 'replaced';
      incoming.setVolume(overlap ? 0 : 1);
    } catch {
      return request === this.request ? 'failed' : 'replaced';
    }

    let blocked = false;
    try {
      await incoming.play();
    } catch (error) {
      if (request !== this.request) return 'replaced';
      blocked = error instanceof Error && error.name === 'NotAllowedError';
      if (!blocked) return 'failed';
    }
    if (request !== this.request) {
      incoming.pause();
      return 'replaced';
    }

    const { current } = this.snapshot;
    if (remember && current && current.id !== track.id) this.history.push(current);
    this.recent = [track.id, ...this.recent.filter((id) => id !== track.id)].slice(0, MAX_RECENT);
    this.active = decks.indexOf(incoming);
    this.changing = false;
    this.update({
      status: blocked ? 'paused' : 'playing',
      current: track,
      upNext: this.pick(track),
      positionSeconds: 0,
      durationSeconds: incoming.duration() ?? track.durationSeconds,
      problem: blocked ? 'tap-to-play' : null,
    });

    if (outgoing !== incoming) {
      if (overlap && !blocked) {
        this.fade = { startedAt: Date.now(), seconds: fadeSeconds, outgoing };
      } else {
        this.clear(outgoing);
      }
    }
    if (blocked) this.stopTimer();
    else this.startTimer();
    return 'done';
  }

  private hasEnded(): boolean {
    const duration = this.deck.duration();
    return duration !== null && this.deck.position() >= duration - 0.05;
  }

  private tick = (): void => {
    this.stepFade();
    const position = this.deck.position();
    const duration = this.deck.duration();
    if (Math.floor(position) !== Math.floor(this.snapshot.positionSeconds)) {
      this.update({
        positionSeconds: position,
        durationSeconds: duration ?? this.snapshot.durationSeconds,
      });
    }
    if (!this.options.canFade || this.changing || this.fade || duration === null) return;
    const fadeSeconds = Math.min(SONG_FADE_SECONDS, duration / 4);
    if (position > 0 && duration - position <= fadeSeconds) {
      void this.changeTo(this.snapshot.upNext, fadeSeconds);
    }
  };

  private stepFade(): void {
    if (!this.fade) return;
    const progress = (Date.now() - this.fade.startedAt) / 1000 / this.fade.seconds;
    if (progress >= 1) return this.endFade();
    // Equal-power curves keep the loudness even through the change.
    this.deck.setVolume(Math.sin((progress * Math.PI) / 2));
    this.fade.outgoing.setVolume(Math.cos((progress * Math.PI) / 2));
  }

  private endFade(): void {
    if (!this.fade) return;
    this.clear(this.fade.outgoing);
    this.deck.setVolume(1);
    this.fade = null;
  }

  private clear(deck: Deck): void {
    deck.unload();
    this.release.get(deck)?.();
    this.release.delete(deck);
  }

  private startTimer(): void {
    this.timer ??= setInterval(this.tick, TICK_MS);
  }

  private stopTimer(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }
}
