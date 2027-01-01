import type { Deck } from '@/engine/music-engine';

const LOAD_TIMEOUT_MS = 15_000;
/** A browser pause this soon after starting is a side effect of switching players, not a phone call. */
const FALSE_PAUSE_MS = 1_000;
/** A tiny silent sound, played during a tap to get the browser's permission for later. */
const SILENCE =
  'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';

/** An audio player built on the browser's own audio element. */
export function createAudioDeck(): Deck {
  const audio = new Audio();
  audio.preload = 'auto';
  let expectPause = true;
  let loads = 0;
  let startedAt = 0;
  let resumed = false;

  const deck: Deck = {
    onEnded: null,
    onInterrupted: null,

    unlock() {
      expectPause = true;
      audio.src = SILENCE;
      audio.play().catch(() => {});
    },

    load(url) {
      const load = ++loads;
      expectPause = true;
      return new Promise<void>((resolve, reject) => {
        const finish = (done: () => void) => {
          clearTimeout(timer);
          audio.removeEventListener('canplay', onReady);
          audio.removeEventListener('error', onError);
          if (load === loads) done();
          else reject(new Error('Replaced by a newer song'));
        };
        const onReady = () => finish(resolve);
        const onError = () => finish(() => reject(new Error('This file can’t be played')));
        const timer = setTimeout(onError, LOAD_TIMEOUT_MS);
        audio.addEventListener('canplay', onReady);
        audio.addEventListener('error', onError);
        audio.src = url;
        audio.load();
      });
    },

    async play() {
      await audio.play();
      expectPause = false;
      startedAt = Date.now();
      resumed = false;
    },

    pause() {
      expectPause = true;
      audio.pause();
    },

    unload() {
      loads++;
      expectPause = true;
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    },

    setVolume(volume) {
      audio.volume = Math.min(1, Math.max(0, volume));
    },

    seek(seconds) {
      audio.currentTime = seconds;
    },

    position: () => audio.currentTime,
    duration: () => (Number.isFinite(audio.duration) ? audio.duration : null),
  };

  audio.addEventListener('ended', () => deck.onEnded?.());
  audio.addEventListener('pause', () => {
    // Pause events arrive late, so one from loading this song can land after it has started.
    if (expectPause || !audio.paused || audio.ended) return;
    if (!resumed && Date.now() - startedAt < FALSE_PAUSE_MS) {
      resumed = true;
      audio.play().catch(() => deck.onInterrupted?.());
      return;
    }
    deck.onInterrupted?.();
  });
  return deck;
}

/** iPhone and iPad browsers ignore volume changes, which makes a crossfade impossible there. */
export function canSetVolume(): boolean {
  const audio = new Audio();
  audio.volume = 0.5;
  return audio.volume === 0.5;
}
