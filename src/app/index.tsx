import { Redirect, router } from 'expo-router';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { RoadSign } from '@/components/RoadSign';
import { ROAD_STATES } from '@/constants/road-states';
import { colors, fonts, spacing, WIDE_LAYOUT_MIN_WIDTH } from '@/constants/theme';
import { usePreferences } from '@/context/preferences';

export default function WelcomeScreen() {
  const { width } = useWindowDimensions();
  const { preferences, ready } = usePreferences();
  const wide = width >= WIDE_LAYOUT_MIN_WIDTH;

  if (!ready) return null;
  if (preferences.onboardingComplete) return <Redirect href="/drive" />;

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={[styles.content, wide && styles.contentWide]}>
        <View style={wide ? styles.column : undefined}>
          <Text style={styles.brand}>VibeLane</Text>
          <Text role="heading" aria-level={1} style={[styles.headline, wide && styles.headlineWide]}>
            Music that follows the road
          </Text>
          <Text style={styles.intro}>
            Your speed sets the mood. Each song finishes before the music changes.
          </Text>
          <View style={styles.action}>
            <Button label="Set up VibeLane" onPress={() => router.push('/onboarding')} />
            <Text style={styles.note}>Your choices stay on this device.</Text>
          </View>
        </View>

        <View style={[styles.signs, wide && styles.column]}>
          {ROAD_STATES.map((state) => (
            <RoadSign
              key={state}
              state={state}
              region={preferences.region}
              unit={preferences.speedUnit}
            />
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, padding: spacing.lg, gap: spacing.xl },
  contentWide: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    width: '100%',
    maxWidth: 1320,
    padding: spacing.xl,
    gap: spacing.xxl,
  },
  column: { flex: 1 },
  brand: { fontFamily: fonts.black, fontSize: 24, lineHeight: 32, color: colors.text },
  headline: {
    fontFamily: fonts.black,
    fontSize: 44,
    lineHeight: 50,
    color: colors.text,
    marginTop: spacing.lg,
  },
  headlineWide: { fontSize: 68, lineHeight: 74 },
  intro: {
    fontFamily: fonts.regular,
    fontSize: 20,
    lineHeight: 30,
    color: colors.textMuted,
    marginTop: spacing.md,
    maxWidth: 480,
  },
  action: { marginTop: spacing.xl, gap: spacing.sm, maxWidth: 480 },
  note: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 24, color: colors.textMuted },
  signs: { gap: spacing.md },
});
