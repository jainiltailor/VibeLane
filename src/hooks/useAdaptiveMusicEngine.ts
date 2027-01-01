import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';

import { MusicEngine } from '@/engine/music-engine';
import type { MusicSettings, MusicSnapshot, TrackMedia } from '@/engine/music-engine';
import { canSetVolume, createAudioDeck } from '@/platform/audio-deck';
import { connectMediaButtons, showNowPlaying } from '@/platform/media-session';
import type { Track } from '@/types';

export interface MusicControls {
  play: () => void;
  pause: () => void;
  toggle: () => void;
  next: () => void;
  previous: () => void;
}

/**
 * Plays songs that follow the road state. When the road changes, the current song finishes and
 * crossfades into one that fits, so a brief change of speed never cuts a song short.
 */
export function useAdaptiveMusicEngine(
  settings: MusicSettings,
  getMedia: (track: Track) => Promise<TrackMedia>,
): MusicSnapshot & MusicControls {
  const [engine] = useState(
    () =>
      new MusicEngine(
        { decks: [createAudioDeck(), createAudioDeck()], getMedia, canFade: canSetVolume() },
        settings,
      ),
  );
  const snapshot = useSyncExternalStore(engine.subscribe, engine.getSnapshot, engine.getSnapshot);

  const { tracks, roadState, preferences } = settings;
  useEffect(() => {
    engine.updateSettings({ tracks, roadState, preferences });
  }, [engine, tracks, roadState, preferences]);

  useEffect(() => {
    const disconnect = connectMediaButtons(engine);
    return () => {
      disconnect();
      engine.pause();
    };
  }, [engine]);

  const { current, status } = snapshot;
  useEffect(() => showNowPlaying(current, status), [current, status]);

  return useMemo(
    () => ({
      ...snapshot,
      play: engine.play,
      pause: engine.pause,
      toggle: engine.toggle,
      next: engine.next,
      previous: engine.previous,
    }),
    [snapshot, engine],
  );
}
