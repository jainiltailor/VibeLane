import { StyleSheet, Text, View } from 'react-native';

import { REGIONS } from '@/constants/regions';
import { ROAD_STATE_INFO, roadName, speedRangeLabel } from '@/constants/road-states';
import { fonts, radius, spacing } from '@/constants/theme';
import type { RegionId, RoadState, SpeedUnit } from '@/types';

interface RoadSignProps {
  state: RoadState;
  region: RegionId;
  unit: SpeedUnit;
}

/** A road state shown as a local road sign, with the speed it covers and the music it plays. */
export function RoadSign({ state, region, unit }: RoadSignProps) {
  const info = ROAD_STATE_INFO[state];
  const { panel, ink } = REGIONS[region].signs[state];

  return (
    <View style={[styles.panel, { backgroundColor: panel }]}>
      <View style={[styles.inner, { borderColor: ink }]}>
        <View style={styles.topRow}>
          <Text role="heading" aria-level={2} style={[styles.name, { color: ink }]}>
            {info.name}
          </Text>
          <Text style={[styles.speed, { color: ink }]}>{speedRangeLabel(state, region, unit)}</Text>
        </View>
        <Text style={[styles.detail, { color: ink }]}>{roadName(state, region)}</Text>
        <Text style={[styles.detail, { color: ink }]}>{info.music}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { borderRadius: radius.md, padding: 5 },
  inner: {
    borderWidth: 3,
    borderRadius: radius.md - 4,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    columnGap: spacing.md,
  },
  name: { fontFamily: fonts.black, fontSize: 40, lineHeight: 50 },
  speed: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 28 },
  detail: { fontFamily: fonts.regular, fontSize: 18, lineHeight: 26 },
});
