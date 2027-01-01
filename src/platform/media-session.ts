import type { MusicSnapshot } from '@/engine/music-engine';

interface MediaControls {
  play: () => void;
  pause: () => void;
  next: () => void;
  previous: () => void;
}

/** Connects lock-screen, headset, steering-wheel and keyboard media buttons. */
export function connectMediaButtons(controls: MediaControls): () => void {
  if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return () => {};
  const actions: [MediaSessionAction, () => void][] = [
    ['play', controls.play],
    ['pause', controls.pause],
    ['nexttrack', controls.next],
    ['previoustrack', controls.previous],
  ];
  for (const [action, handler] of actions) navigator.mediaSession.setActionHandler(action, handler);
  return () => {
    for (const [action] of actions) navigator.mediaSession.setActionHandler(action, null);
  };
}

export function showNowPlaying(
  track: MusicSnapshot['current'],
  status: MusicSnapshot['status'],
): void {
  if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
  navigator.mediaSession.playbackState =
    status === 'playing' ? 'playing' : track ? 'paused' : 'none';
  navigator.mediaSession.metadata = track
    ? new MediaMetadata({
        title: track.title,
        artist: track.artist,
        artwork: [{ src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' }],
      })
    : null;
}
