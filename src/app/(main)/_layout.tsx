import { Redirect, Stack } from 'expo-router';

import { colors } from '@/constants/theme';
import { LibraryProvider } from '@/context/library';
import { MusicProvider } from '@/context/music';
import { usePreferences } from '@/context/preferences';
import { TrafficProvider } from '@/context/traffic';

/** Keeps the music and speed detection running while moving between these screens. */
export default function MainLayout() {
  const { preferences, ready } = usePreferences();
  if (!ready) return null;
  if (!preferences.onboardingComplete) return <Redirect href="/" />;

  return (
    <TrafficProvider>
      <LibraryProvider>
        <MusicProvider>
          <Stack
            screenOptions={{
              headerShown: false,
              title: 'VibeLane',
              contentStyle: { backgroundColor: colors.background },
            }}
          />
        </MusicProvider>
      </LibraryProvider>
    </TrafficProvider>
  );
}
