import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Chip } from '@/components/Chip';
import { Tappable } from '@/components/Tappable';
import { LANGUAGE_NAMES } from '@/constants/options';
import { REGIONS } from '@/constants/regions';
import { ROAD_STATE_INFO, ROAD_STATES } from '@/constants/road-states';
import { colors, fonts, radius, spacing } from '@/constants/theme';
import type { RegionId, RoadState, Song } from '@/types';

interface SongRowProps {
  song: Song;
  region: RegionId;
  selected: boolean;
  onToggle: (id: string) => void;
  onSetState: (id: string, state: RoadState) => void;
}

export const SongRow = memo(function SongRow({
  song,
  region,
  selected,
  onToggle,
  onSetState,
}: SongRowProps) {
  const details = [
    song.artist,
    song.language ? LANGUAGE_NAMES[song.language] : 'No language set',
    song.bpm ? `${song.bpm} BPM` : null,
    song.checked ? null : 'Best guess',
  ].filter(Boolean);

  return (
    <View style={styles.row}>
      <Tappable
        role="checkbox"
        aria-checked={selected}
        aria-label={`Select ${song.title}`}
        onPress={() => onToggle(song.id)}
        style={styles.select}
      >
        <View style={[styles.box, selected && styles.boxSelected]}>
          {selected ? <Text style={styles.tick}>✓</Text> : null}
        </View>
        <View style={styles.text}>
          <Text numberOfLines={1} style={styles.title}>
            {song.title}
          </Text>
          <Text numberOfLines={2} style={styles.details}>
            {details.join(', ')}
          </Text>
        </View>
      </Tappable>
      <View role="group" aria-label={`Vibe for ${song.title}`} style={styles.states}>
        {ROAD_STATES.map((state) => (
          <Chip
            key={state}
            label={ROAD_STATE_INFO[state].name}
            selected={song.roadState === state}
            panel={REGIONS[region].signs[state].panel}
            ink={REGIONS[region].signs[state].ink}
            onPress={() => onSetState(song.id, state)}
          />
        ))}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.surface,
  },
  select: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 280,
    flexDirection: 'row',
    justifyContent: 'flex-start',
    gap: spacing.md,
    borderRadius: radius.sm,
  },
  box: {
    width: 28,
    height: 28,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxSelected: { backgroundColor: colors.text, borderColor: colors.text },
  tick: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 22, color: colors.background },
  text: { flex: 1 },
  title: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 26, color: colors.text },
  details: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 22, color: colors.textMuted },
  states: { flexDirection: 'row', gap: spacing.sm },
});
