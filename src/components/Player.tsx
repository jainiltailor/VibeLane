import { StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { Tappable } from '@/components/Tappable';
import { colors, fonts, spacing } from '@/constants/theme';
import { useMusic } from '@/context/music';
import { FIRST_FOCUS_ID } from '@/platform/arrow-keys';

const PROBLEMS = {
  'no-music': 'There are no songs to play yet. Add your music, or choose free tracks in Settings.',
  'cannot-play': 'None of these songs could be played. Try adding them again.',
  'tap-to-play': 'Press play to carry on.',
} as const;

/** What's on, what's next, and big playback controls. */
export function Player() {
  const music = useMusic();
  const { current, upNext, status, problem, positionSeconds, durationSeconds } = music;
  const playing = status === 'playing' || status === 'loading';
  const progress = durationSeconds ? Math.min(1, positionSeconds / durationSeconds) : 0;

  return (
    <View style={styles.wrap}>
      <View style={styles.text}>
        <Text numberOfLines={1} style={styles.title}>
          {current?.title ?? (status === 'loading' ? 'Starting' : 'Ready when you are')}
        </Text>
        <Text numberOfLines={problem ? 3 : 1} style={[styles.detail, problem && styles.problem]}>
          {problem ? PROBLEMS[problem] : (current?.artist ?? 'Press play to start')}
        </Text>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${progress * 100}%` }]} />
        </View>
        <Text numberOfLines={1} style={styles.detail}>
          {upNext ? `Next: ${upNext.title}` : ' '}
        </Text>
      </View>

      <View style={styles.controls}>
        <Tappable
          aria-label="Previous song"
          disabled={!current}
          onPress={music.previous}
          style={styles.side}
        >
          <Icon name="previous" size={40} color={colors.text} />
        </Tappable>
        <Tappable
          id={FIRST_FOCUS_ID}
          aria-label={playing ? 'Pause' : 'Play'}
          onPress={music.toggle}
          style={styles.main}
        >
          <Icon name={playing ? 'pause' : 'play'} size={52} color={colors.background} />
        </Tappable>
        <Tappable aria-label="Next song" disabled={!current} onPress={music.next} style={styles.side}>
          <Icon name="next" size={40} color={colors.text} />
        </Tappable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  text: { gap: spacing.xs },
  title: { fontFamily: fonts.black, fontSize: 28, lineHeight: 36, color: colors.text },
  detail: { fontFamily: fonts.regular, fontSize: 18, lineHeight: 26, color: colors.textMuted },
  problem: { color: colors.warning },
  track: { height: 6, borderRadius: 3, backgroundColor: colors.surface, overflow: 'hidden' },
  fill: { height: 6, backgroundColor: colors.text },
  controls: { flexDirection: 'row', gap: spacing.sm },
  side: {
    flex: 1,
    height: 96,
    borderRadius: 48,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  main: { flex: 1.4, height: 96, borderRadius: 48, backgroundColor: colors.text },
});
