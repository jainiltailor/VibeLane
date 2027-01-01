import { StyleSheet, Text, View } from 'react-native';

import { Tappable } from '@/components/Tappable';
import { colors, fonts, radius, spacing } from '@/constants/theme';

interface ChoiceGridProps<T extends string> {
  label: string;
  options: readonly { value: T; label: string; detail?: string }[];
  selected: readonly T[];
  onPress: (value: T) => void;
}

/** Large choices that wrap to fit the screen. The parent decides if one or many can be selected. */
export function ChoiceGrid<T extends string>({ label, options, selected, onPress }: ChoiceGridProps<T>) {
  return (
    <View style={styles.section}>
      <Text role="heading" aria-level={2} style={styles.heading}>
        {label}
      </Text>
      <View role="group" aria-label={label} style={styles.grid}>
        {options.map((option) => {
          const active = selected.includes(option.value);
          return (
            <Tappable
              key={option.value}
              aria-pressed={active}
              onPress={() => onPress(option.value)}
              style={[styles.option, active && styles.active]}
            >
              <Text style={[styles.label, active && styles.activeText]}>{option.label}</Text>
              {option.detail ? (
                <Text style={[styles.detail, active && styles.activeText]}>{option.detail}</Text>
              ) : null}
            </Tappable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  heading: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 28, color: colors.text },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  option: {
    flexGrow: 1,
    flexBasis: 150,
    alignItems: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.sm,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  active: { backgroundColor: colors.text, borderColor: colors.text },
  label: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 28, color: colors.text },
  detail: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 22, color: colors.textMuted },
  activeText: { color: colors.background },
});
