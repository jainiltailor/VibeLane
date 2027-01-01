import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { colors } from '@/constants/theme';
import { PreferencesProvider } from '@/context/preferences';
import { useArrowKeyNavigation } from '@/platform/arrow-keys';

export default function RootLayout() {
  useArrowKeyNavigation();
  const [fontsLoaded, fontError] = useFonts({
    Overpass_400Regular: require('../../assets/fonts/Overpass_400Regular.ttf'),
    Overpass_700Bold: require('../../assets/fonts/Overpass_700Bold.ttf'),
    Overpass_900Black: require('../../assets/fonts/Overpass_900Black.ttf'),
  });

  // If a font fails, carry on with the system font.
  if (!fontsLoaded && !fontError) return null;

  return (
    <PreferencesProvider>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          title: 'VibeLane',
          contentStyle: { backgroundColor: colors.background },
        }}
      />
    </PreferencesProvider>
  );
}
