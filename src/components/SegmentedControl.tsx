import { StyleSheet, Text, View } from 'react-native';

import { Tappable } from '@/components/Tappable';
import { colors, fonts, radius, spacing } from '@/constants/theme';

interface SegmentedControlProps<T extends string> {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

/** A short row of choices where exactly one is active. */
export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  return (
    <View role="group" aria-label={label} style={styles.group}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Tappable
            key={option.value}
            aria-pressed={selected}
            onPress={() => onChange(option.value)}
            style={[styles.option, selected && styles.selected]}
          >
            <Text numberOfLines={1} style={[styles.label, selected && styles.selectedLabel]}>
              {option.label}
            </Text>
          </Tappable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { flexDirection: 'row', gap: spacing.sm },
  option: {
    flex: 1,
    paddingHorizontal: spacing.xs,
    borderRadius: radius.sm,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  selected: { backgroundColor: colors.text, borderColor: colors.text },
  label: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 26, color: colors.text },
  selectedLabel: { color: colors.background },
});
