import { ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  CarChoices,
  LanguageChoice,
  MoodChoice,
  MusicSourceChoice,
  NavigationChoice,
  RegionChoice,
} from '@/components/PreferenceChoices';
import { ScreenHeader } from '@/components/ScreenHeader';
import { colors, fonts, spacing } from '@/constants/theme';
import { usePreferences } from '@/context/preferences';

export default function SettingsScreen() {
  const { ready, saveFailed } = usePreferences();
  if (!ready) return null;

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <ScreenHeader title="Settings" />
        <RegionChoice />
        <CarChoices />
        <LanguageChoice />
        <MoodChoice />
        <MusicSourceChoice />
        <NavigationChoice />
        <Text role="status" style={[styles.note, saveFailed && styles.failed]}>
          {saveFailed
            ? 'This browser blocked saving, so changes will reset when you refresh.'
            : 'Changes save straight away, on this device only.'}
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.xl, width: '100%', maxWidth: 760, alignSelf: 'center' },
  note: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 24, color: colors.textMuted },
  failed: { color: colors.warning },
});
