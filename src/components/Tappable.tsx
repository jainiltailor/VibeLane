import { useState } from 'react';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import type { PressableProps, StyleProp, ViewStyle } from 'react-native';

import { colors, TOUCH_TARGET } from '@/constants/theme';

interface TappableProps extends Omit<PressableProps, 'style' | 'children'> {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}

/** Base for everything that can be pressed: large target, and a clear ring for keyboard and TV remote. */
export function Tappable({ children, style, disabled, ...props }: TappableProps) {
  const [focused, setFocused] = useState(false);

  return (
    <Pressable
      role="button"
      {...props}
      disabled={disabled}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={({ pressed }) => [
        styles.base,
        style,
        pressed && styles.pressed,
        disabled && styles.disabled,
        focused && styles.focused,
      ]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { minHeight: TOUCH_TARGET, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.75 },
  disabled: { opacity: 0.4 },
  focused: { outlineColor: colors.focus, outlineOffset: 3, outlineStyle: 'solid', outlineWidth: 3 },
});
