import { StyleSheet, Text } from 'react-native';

import { Tappable } from '@/components/Tappable';
import { colors, fonts, radius, spacing } from '@/constants/theme';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary';
  disabled?: boolean;
  /** Narrower, for rows with little space. Just as tall to tap. */
  compact?: boolean;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  compact = false,
}: ButtonProps) {
  const primary = variant === 'primary';
  return (
    <Tappable
      onPress={onPress}
      disabled={disabled}
      style={[styles.button, primary ? styles.primary : styles.secondary, compact && styles.compact]}
    >
      <Text style={[styles.label, primary && styles.primaryLabel]}>{label}</Text>
    </Tappable>
  );
}

const styles = StyleSheet.create({
  button: { borderRadius: radius.sm, borderWidth: 2, paddingHorizontal: spacing.lg },
  primary: { backgroundColor: colors.text, borderColor: colors.text },
  secondary: { backgroundColor: colors.surface, borderColor: colors.border },
  compact: { paddingHorizontal: spacing.sm + spacing.xs },
  label: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 28, color: colors.text, textAlign: 'center' },
  primaryLabel: { color: colors.background },
});
