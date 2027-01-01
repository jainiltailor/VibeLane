import { StyleSheet, Text, View } from 'react-native';

import { REGIONS } from '@/constants/regions';
import { ROAD_STATE_INFO, roadName, toDisplaySpeed, unitLabel } from '@/constants/road-states';
import { fonts, radius, spacing } from '@/constants/theme';
import type { RegionId, SpeedUnit, TrafficState } from '@/types';

interface RoadStatePanelProps {
  traffic: TrafficState;
  region: RegionId;
  unit: SpeedUnit;
  /** Bigger type for split-screen layouts. */
  large: boolean;
}

function statusText({ lockedState, pending, source, gpsStatus }: TrafficState): string {
  if (lockedState) return 'Vibe locked by you';
  if (source === 'gps' && gpsStatus === 'waiting') return 'Looking for GPS';
  if (source === 'gps' && gpsStatus !== 'live') return 'Speed detection is off';
  if (pending) return `${ROAD_STATE_INFO[pending.state].name} in ${pending.seconds} s if this speed holds`;
  return 'Next song will match';
}

function roadText({ lockedState, roadState, speedMph }: TrafficState, region: RegionId): string {
  if (lockedState) return 'Vibe Lock';
  if (speedMph === null) return 'No speed reading';
  return roadState === 'calm' && speedMph < 1 ? 'Stopped' : roadName(roadState, region);
}

/** The current road state as one big sign, readable at a glance. */
export function RoadStatePanel({ traffic, region, unit, large }: RoadStatePanelProps) {
  const { roadState, speedMph } = traffic;
  const { panel, ink } = REGIONS[region].signs[roadState];
  const text = { color: ink };

  return (
    <View style={[styles.panel, { backgroundColor: panel }]}>
      <View style={[styles.inner, { borderColor: ink }]}>
        <View role="status">
          <Text style={[styles.road, text]}>
            {roadText(traffic, region)}
          </Text>
          <Text style={[styles.name, large && styles.nameLarge, text]}>
            {ROAD_STATE_INFO[roadState].name}
          </Text>
        </View>
        <View style={styles.speedRow}>
          <Text style={[styles.speed, large && styles.speedLarge, text]}>
            {speedMph === null ? '–' : toDisplaySpeed(speedMph, unit)}
          </Text>
          <Text style={[styles.unit, text]}>{unitLabel(unit)}</Text>
        </View>
        <Text style={[styles.status, text]}>{statusText(traffic)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { flexGrow: 1, borderRadius: radius.md, padding: 5 },
  inner: {
    flexGrow: 1,
    justifyContent: 'space-between',
    borderWidth: 4,
    borderRadius: radius.md - 4,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  road: { fontFamily: fonts.bold, fontSize: 24, lineHeight: 32 },
  name: { fontFamily: fonts.black, fontSize: 60, lineHeight: 68 },
  nameLarge: { fontSize: 84, lineHeight: 92 },
  speedRow: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm },
  speed: { fontFamily: fonts.black, fontSize: 64, lineHeight: 72, fontVariant: ['tabular-nums'] },
  speedLarge: { fontSize: 120, lineHeight: 128 },
  unit: { fontFamily: fonts.bold, fontSize: 26, lineHeight: 34 },
  status: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 26 },
});
