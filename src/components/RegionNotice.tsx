import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { detectCurrentRegion, REGIONS, settingsForRegion } from '@/constants/regions';
import { unitLabel } from '@/constants/road-states';
import { colors, fonts, radius, spacing } from '@/constants/theme';
import { usePreferences } from '@/context/preferences';

/** Offers to switch units and signs when the driver has travelled to another region. */
export function RegionNotice() {
  const { preferences, updatePreferences } = usePreferences();
  const [detected] = useState(detectCurrentRegion);
  const { region } = detected;
  if (region === preferences.region || region === preferences.ignoredRegion) return null;

  const { name, speedUnit } = REGIONS[region];
  const place = region === 'other' ? 'a new region' : region === 'europe' ? 'Europe' : `the ${name}`;
  return (
    <View role="status" style={styles.notice}>
      <Text style={styles.text}>
        It looks like you’re in {region === 'india' ? 'India' : place}. Use local signs and {unitLabel(speedUnit)}?
      </Text>
      <View style={styles.actions}>
        <View style={styles.action}>
          <Button label="Switch" onPress={() => updatePreferences(settingsForRegion(region, detected))} />
        </View>
        <View style={styles.action}>
          <Button
            label={`Keep ${unitLabel(preferences.speedUnit)}`}
            variant="secondary"
            onPress={() => updatePreferences({ ignoredRegion: region })}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  notice: { gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface },
  text: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 26, color: colors.text },
  actions: { flexDirection: 'row', gap: spacing.sm },
  action: { flex: 1 },
});
