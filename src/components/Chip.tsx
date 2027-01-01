import { StyleSheet, Text } from 'react-native';

import { Tappable } from '@/components/Tappable';
import { colors, fonts, radius, spacing } from '@/constants/theme';

interface ChipProps {
  label: string;
  /** What a screen reader says, when the label alone is unclear. */
  description?: string;
  selected: boolean;
  onPress: () => void;
  /** Colours to use when selected. */
  panel?: string;
  ink?: string;
}

/** A compact choice for lists. Only used on screens that are closed while driving. */
export function Chip({
  label,
  description,
  selected,
  onPress,
  panel = colors.text,
  ink = colors.background,
}: ChipProps) {
  return (
    <Tappable
      aria-label={description}
      aria-pressed={selected}
      onPress={onPress}
      style={[styles.chip, selected && { backgroundColor: panel, borderColor: panel }]}
    >
      <Text style={[styles.label, selected && { color: ink }]}>{label}</Text>
    </Tappable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 48,
    paddingHorizontal: spacing.md,
    borderRadius: radius.sm,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  label: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 24, color: colors.text },
});
