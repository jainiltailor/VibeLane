import { createContext, use, useMemo } from 'react';
import type { ReactNode } from 'react';

import { FREE_TRACKS } from '@/constants/free-tracks';
import { useLibrary } from '@/context/library';
import { usePreferences } from '@/context/preferences';
import { useTraffic } from '@/context/traffic';
import { useAdaptiveMusicEngine } from '@/hooks/useAdaptiveMusicEngine';
import { getTrackMedia } from '@/platform/track-media';

type MusicContextValue = ReturnType<typeof useAdaptiveMusicEngine>;

const MusicContext = createContext<MusicContextValue | null>(null);

export function MusicProvider({ children }: { children: ReactNode }) {
  const { preferences } = usePreferences();
  const { roadState } = useTraffic();
  const { songs } = useLibrary();
  const tracks = useMemo(() => [...songs, ...FREE_TRACKS], [songs]);
  const music = useAdaptiveMusicEngine({ tracks, roadState, preferences }, getTrackMedia);
  return <MusicContext value={music}>{children}</MusicContext>;
}

export function useMusic(): MusicContextValue {
  const value = use(MusicContext);
  if (!value) throw new Error('useMusic must be used inside MusicProvider');
  return value;
}
