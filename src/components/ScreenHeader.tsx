import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { colors, fonts, spacing } from '@/constants/theme';

/** Title and a way back to the driving screen. */
export function ScreenHeader({ title }: { title: string }) {
  return (
    <View style={styles.header}>
      <Button
        label="Back"
        variant="secondary"
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/drive'))}
      />
      <Text role="heading" aria-level={1} style={styles.title}>
        {title}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  title: { flex: 1, fontFamily: fonts.black, fontSize: 32, lineHeight: 40, color: colors.text },
});
