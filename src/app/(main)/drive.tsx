import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { Player } from '@/components/Player';
import { RegionNotice } from '@/components/RegionNotice';
import { RoadStatePanel } from '@/components/RoadStatePanel';
import { SegmentedControl } from '@/components/SegmentedControl';
import { SpeedSlider } from '@/components/SpeedSlider';
import { ROAD_STATE_INFO, ROAD_STATES } from '@/constants/road-states';
import { colors, fonts, spacing } from '@/constants/theme';
import { useMusic } from '@/context/music';
import { usePreferences } from '@/context/preferences';
import { useTraffic } from '@/context/traffic';
import { isHandheld } from '@/platform/gps';
import { openMaps } from '@/platform/open-maps';
import { usePlaybackShortcuts } from '@/platform/shortcuts';
import { useWakeLock } from '@/platform/wake-lock';
import type { RoadState, SpeedSource } from '@/types';

const SPLIT_MIN_WIDTH = 640;
const LARGE_MIN_HEIGHT = 600;

const VIBE_OPTIONS: readonly { value: RoadState | 'auto'; label: string }[] = [
  { value: 'auto', label: 'Auto' },
  ...ROAD_STATES.map((state) => ({ value: state, label: ROAD_STATE_INFO[state].name })),
];
const SOURCE_OPTIONS: readonly { value: SpeedSource; label: string }[] = [
  { value: 'gps', label: 'Live speed' },
  { value: 'simulator', label: 'Simulator' },
];
const GPS_PROBLEMS = {
  denied: 'Location is blocked. Allow it in your browser’s site settings, or use the simulator.',
  unavailable: 'This device can’t share its location. Use the simulator instead.',
} as const;

export default function DriveScreen() {
  const { width, height } = useWindowDimensions();
  const { preferences } = usePreferences();
  const traffic = useTraffic();
  const music = useMusic();
  const [handheld] = useState(isHandheld);

  const { source, gpsStatus, lockedState } = traffic;
  const gpsOn = source === 'gps' && (gpsStatus === 'live' || gpsStatus === 'waiting');
  const split = width >= SPLIT_MIN_WIDTH && width > height;

  useWakeLock(music.status === 'playing' || gpsOn);
  usePlaybackShortcuts(music);

  const road = (
    <View style={[styles.column, split && styles.fill]}>
      <RoadStatePanel
        traffic={traffic}
        region={preferences.region}
        unit={preferences.speedUnit}
        large={split && height >= LARGE_MIN_HEIGHT}
      />
      {source === 'gps' && !gpsOn && (
        <>
          <Button label="Turn on speed detection" onPress={traffic.startGps} />
          {gpsStatus !== 'off' && (
            <Text role="alert" style={styles.warning}>
              {GPS_PROBLEMS[gpsStatus as keyof typeof GPS_PROBLEMS]}
            </Text>
          )}
        </>
      )}
    </View>
  );

  const speedSource = (
    <View style={styles.section}>
      <SegmentedControl
        label="Speed from"
        options={SOURCE_OPTIONS}
        value={source}
        onChange={traffic.setSource}
      />
      {source === 'simulator' && (
        <SpeedSlider
          mph={traffic.speedMph ?? 0}
          unit={preferences.speedUnit}
          onChange={traffic.setSimulatedMph}
        />
      )}
    </View>
  );

  const controls = (
    <View style={[styles.column, split && styles.fill]}>
      <Player />
      <SegmentedControl
        label="Vibe Lock"
        options={VIBE_OPTIONS}
        value={lockedState ?? 'auto'}
        onChange={(value) => traffic.setLockedState(value === 'auto' ? null : value)}
      />
      <Button
        label={preferences.navigationApp === 'google-maps' ? 'Open Google Maps' : 'Open Apple Maps'}
        onPress={() => openMaps(preferences.navigationApp)}
      />
      {handheld && gpsOn && (
        <Text style={styles.note}>
          Music keeps playing in Maps, but speed switching pauses until you come back.
        </Text>
      )}
    </View>
  );

  // The driver reaches for the controls, so they go on the driver's side.
  const columns = preferences.driverSeat === 'right' ? [road, controls] : [controls, road];

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.topRow}>
          <Text role="heading" aria-level={1} style={styles.brand}>
            VibeLane
          </Text>
          <View style={styles.links}>
            <Button compact label="My music" variant="secondary" onPress={() => router.push('/library')} />
            <Button compact label="Settings" variant="secondary" onPress={() => router.push('/settings')} />
          </View>
        </View>
        <RegionNotice />
        {split ? (
          <View style={styles.split}>
            <View style={styles.half}>{columns[0]}</View>
            <View style={styles.half}>{columns[1]}</View>
          </View>
        ) : (
          <>
            {road}
            {controls}
          </>
        )}
        {speedSource}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: {
    flexGrow: 1,
    padding: spacing.md,
    gap: spacing.md,
    width: '100%',
    maxWidth: 1600,
    alignSelf: 'center',
  },
  topRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  brand: { fontFamily: fonts.black, fontSize: 24, lineHeight: 32, color: colors.text },
  links: { flexDirection: 'row', gap: spacing.sm },
  split: { flexGrow: 1, flexDirection: 'row', gap: spacing.lg },
  half: { flex: 1 },
  fill: { flexGrow: 1, justifyContent: 'center' },
  column: { gap: spacing.md },
  section: { gap: spacing.md },
  note: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 24, color: colors.textMuted },
  warning: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 26, color: colors.warning },
});
