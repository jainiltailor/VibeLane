import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import {
  LanguageChoice,
  MoodChoice,
  MusicSourceChoice,
  NavigationChoice,
  RegionChoice,
} from '@/components/PreferenceChoices';
import { colors, fonts, spacing } from '@/constants/theme';
import { usePreferences } from '@/context/preferences';

const TITLES = ['You and your music', 'Your mood', 'Your apps'] as const;

export default function OnboardingScreen() {
  const { preferences, ready, saveFailed, updatePreferences } = usePreferences();
  const [step, setStep] = useState(0);

  if (!ready) return null;

  const last = step === TITLES.length - 1;
  const needsLanguage = step === 0 && preferences.languages.length === 0;

  function goForward() {
    if (!last) return setStep(step + 1);
    updatePreferences({ onboardingComplete: true });
    router.replace('/drive');
  }

  function goBack() {
    if (step > 0) return setStep(step - 1);
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView key={step} contentContainerStyle={styles.content}>
        <View>
          <Text style={styles.progress}>
            Step {step + 1} of {TITLES.length}
          </Text>
          <Text role="heading" aria-level={1} style={styles.title}>
            {TITLES[step]}
          </Text>
        </View>

        {step === 0 && (
          <>
            <RegionChoice />
            <LanguageChoice />
          </>
        )}
        {step === 1 && <MoodChoice />}
        {step === 2 && (
          <>
            <MusicSourceChoice />
            <NavigationChoice />
          </>
        )}

        {saveFailed && (
          <Text role="status" style={styles.note}>
            This browser blocked saving, so you’ll need to set up again next time.
          </Text>
        )}
      </ScrollView>

      <View style={styles.footer}>
        {needsLanguage && (
          <Text role="status" style={styles.note}>
            Pick at least one language to continue.
          </Text>
        )}
        <View style={styles.actions}>
          <View style={styles.back}>
            <Button label="Back" variant="secondary" onPress={goBack} />
          </View>
          <View style={styles.forward}>
            <Button label={last ? 'Start driving' : 'Next'} disabled={needsLanguage} onPress={goForward} />
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: {
    padding: spacing.lg,
    gap: spacing.xl,
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
  },
  progress: { fontFamily: fonts.regular, fontSize: 18, lineHeight: 26, color: colors.textMuted },
  title: { fontFamily: fonts.black, fontSize: 40, lineHeight: 48, color: colors.text },
  note: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 24, color: colors.warning },
  footer: {
    padding: spacing.md,
    gap: spacing.sm,
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
  },
  actions: { flexDirection: 'row', gap: spacing.sm },
  back: { flex: 1 },
  forward: { flex: 2 },
});
