import { StyleSheet, Text, View } from 'react-native';

import { toDisplaySpeed, toMph, unitLabel } from '@/constants/road-states';
import { colors, fonts, spacing } from '@/constants/theme';
import type { SpeedUnit } from '@/types';

interface SpeedSliderProps {
  mph: number;
  unit: SpeedUnit;
  onChange: (mph: number) => void;
}

/** Tries out a speed without driving. Uses the browser's slider, so it works with arrow keys too. */
export function SpeedSlider({ mph, unit, onChange }: SpeedSliderProps) {
  const speed = toDisplaySpeed(mph, unit);
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>
        Pretend speed: {speed} {unitLabel(unit)}
      </Text>
      <input
        type="range"
        aria-label="Pretend speed"
        aria-valuetext={`${speed} ${unitLabel(unit)}`}
        min={0}
        max={unit === 'kmh' ? 130 : 80}
        step={unit === 'kmh' ? 5 : 1}
        value={speed}
        onChange={(event) => onChange(toMph(Number(event.currentTarget.value), unit))}
        style={{ width: '100%', height: 48, margin: 0, accentColor: colors.text, cursor: 'pointer' }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  label: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 26, color: colors.text },
});
