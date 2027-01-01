import { StyleSheet, Text, View } from 'react-native';

import { ChoiceGrid } from '@/components/ChoiceGrid';
import { SegmentedControl } from '@/components/SegmentedControl';
import {
  DRIVER_SEAT_OPTIONS,
  LANGUAGE_NAMES,
  MOOD_OPTIONS,
  MUSIC_SOURCE_OPTIONS,
  NAVIGATION_OPTIONS,
  SPEED_UNIT_OPTIONS,
} from '@/constants/options';
import { REGION_IDS, REGIONS, settingsForRegion } from '@/constants/regions';
import { unitLabel } from '@/constants/road-states';
import { colors, fonts, spacing } from '@/constants/theme';
import { usePreferences } from '@/context/preferences';
import type { Language } from '@/types';

const REGION_OPTIONS = REGION_IDS.map((id) => ({
  value: id,
  label: REGIONS[id].name,
  detail: unitLabel(REGIONS[id].speedUnit),
}));

export function RegionChoice() {
  const { preferences, updatePreferences } = usePreferences();
  return (
    <ChoiceGrid
      label="Where do you drive?"
      options={REGION_OPTIONS}
      selected={[preferences.region]}
      onPress={(region) => updatePreferences(settingsForRegion(region))}
    />
  );
}

export function CarChoices() {
  const { preferences, updatePreferences } = usePreferences();
  return (
    <>
      <View style={styles.row}>
        <Text style={styles.label}>Show speed in</Text>
        <SegmentedControl
          label="Show speed in"
          options={SPEED_UNIT_OPTIONS}
          value={preferences.speedUnit}
          onChange={(speedUnit) => updatePreferences({ speedUnit })}
        />
      </View>
      <View style={styles.row}>
        <Text style={styles.label}>Driver sits on the</Text>
        <SegmentedControl
          label="Driver sits on the"
          options={DRIVER_SEAT_OPTIONS}
          value={preferences.driverSeat}
          onChange={(driverSeat) => updatePreferences({ driverSeat })}
        />
        <Text style={styles.note}>On wide screens, the controls go on this side.</Text>
      </View>
    </>
  );
}

export function LanguageChoice() {
  const { preferences, updatePreferences } = usePreferences();
  const { languages, region } = preferences;

  function toggle(language: Language) {
    updatePreferences({
      languages: languages.includes(language)
        ? languages.filter((item) => item !== language)
        : [...languages, language],
    });
  }

  return (
    <ChoiceGrid
      label="Which languages do you listen to?"
      options={REGIONS[region].languages.map((value) => ({ value, label: LANGUAGE_NAMES[value] }))}
      selected={languages}
      onPress={toggle}
    />
  );
}

export function MoodChoice() {
  const { preferences, updatePreferences } = usePreferences();
  return (
    <ChoiceGrid
      label="What’s your driving mood?"
      options={MOOD_OPTIONS}
      selected={[preferences.mood]}
      onPress={(mood) => updatePreferences({ mood })}
    />
  );
}

export function MusicSourceChoice() {
  const { preferences, updatePreferences } = usePreferences();
  return (
    <ChoiceGrid
      label="Where should the music come from?"
      options={MUSIC_SOURCE_OPTIONS}
      selected={[preferences.musicSource]}
      onPress={(musicSource) => updatePreferences({ musicSource })}
    />
  );
}

export function NavigationChoice() {
  const { preferences, updatePreferences } = usePreferences();
  return (
    <ChoiceGrid
      label="Which maps app do you use?"
      options={NAVIGATION_OPTIONS}
      selected={[preferences.navigationApp]}
      onPress={(navigationApp) => updatePreferences({ navigationApp })}
    />
  );
}

const styles = StyleSheet.create({
  row: { gap: spacing.sm },
  label: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 28, color: colors.text },
  note: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 24, color: colors.textMuted },
});
