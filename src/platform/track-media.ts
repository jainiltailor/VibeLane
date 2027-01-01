import { Asset } from 'expo-asset';

import { FREE_TRACK_FILES } from '@/constants/free-tracks';
import type { TrackMedia } from '@/engine/music-engine';
import { readSongFile } from '@/platform/song-store';
import type { Track } from '@/types';

/** Finds something playable for a track: a bundled file, or the driver's own stored song. */
export async function getTrackMedia(track: Track): Promise<TrackMedia> {
  if (track.origin === 'free-tracks') {
    const file = FREE_TRACK_FILES[track.id];
    if (file === undefined) throw new Error('Unknown free track');
    return { url: Asset.fromModule(file).uri, release: () => {} };
  }
  const url = URL.createObjectURL(await readSongFile(track.id));
  return { url, release: () => URL.revokeObjectURL(url) };
}
