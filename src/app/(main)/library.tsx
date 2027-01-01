import { useCallback, useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { ScreenHeader } from '@/components/ScreenHeader';
import { SongRow } from '@/components/SongRow';
import { LANGUAGE_NAMES } from '@/constants/options';
import { REGIONS } from '@/constants/regions';
import { ROAD_STATE_INFO, ROAD_STATES } from '@/constants/road-states';
import { colors, fonts, radius, spacing } from '@/constants/theme';
import { useLibrary } from '@/context/library';
import { usePreferences } from '@/context/preferences';
import { useTraffic } from '@/context/traffic';
import { shouldAddToHomeScreen } from '@/platform/home-screen';
import { canPickFolder, pickAudioFiles } from '@/platform/pick-files';
import type { Language, RoadState, Song } from '@/types';

type Filter = 'all' | 'unchecked' | RoadState;

const FILTERS: readonly { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'unchecked', label: 'Best guesses' },
  ...ROAD_STATES.map((state) => ({ value: state, label: ROAD_STATE_INFO[state].name })),
];
/** Above this the car is moving, so the library closes. */
const MOVING_MPH = 5;

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

function matches(song: Song, filter: Filter, search: string): boolean {
  if (filter === 'unchecked' && song.checked) return false;
  if (filter !== 'all' && filter !== 'unchecked' && song.roadState !== filter) return false;
  return `${song.title} ${song.artist} ${song.folder} ${song.fileName}`.toLowerCase().includes(search);
}

export default function LibraryScreen() {
  const { preferences } = usePreferences();
  const { source, speedMph } = useTraffic();
  const library = useLibrary();
  const { songs, progress, result, labelSongs } = library;

  const [importLanguage, setImportLanguage] = useState<Language | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [search, setSearch] = useState('');
  const [selection, setSelection] = useState<ReadonlySet<string>>(new Set());
  const [confirmingRemoval, setConfirmingRemoval] = useState(false);

  const region = REGIONS[preferences.region];
  const shown = useMemo(() => {
    const text = search.trim().toLowerCase();
    return songs.filter((song) => matches(song, filter, text));
  }, [songs, filter, search]);
  const allShownSelected = shown.length > 0 && shown.every((song) => selection.has(song.id));

  const toggle = useCallback((id: string) => {
    setConfirmingRemoval(false);
    setSelection((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }, []);
  const setState = useCallback(
    (id: string, roadState: RoadState) => labelSongs(new Set([id]), { roadState }),
    [labelSongs],
  );

  async function addMusic(kind: 'files' | 'folder') {
    await library.importFiles(await pickAudioFiles(kind), importLanguage);
  }

  function removeSelected() {
    if (!confirmingRemoval) return setConfirmingRemoval(true);
    library.removeSongs(selection);
    setSelection(new Set());
    setConfirmingRemoval(false);
  }

  if (source === 'gps' && (speedMph ?? 0) > MOVING_MPH) {
    return (
      <SafeAreaView style={styles.screen}>
        <View style={styles.content}>
          <ScreenHeader title="My music" />
          <Text style={styles.body}>Your library opens again when the car is parked.</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      <FlatList
        data={shown}
        keyExtractor={(song) => song.id}
        initialNumToRender={20}
        contentContainerStyle={styles.content}
        renderItem={({ item }) => (
          <SongRow
            song={item}
            region={preferences.region}
            selected={selection.has(item.id)}
            onToggle={toggle}
            onSetState={setState}
          />
        )}
        ListHeaderComponent={
          <View style={styles.header}>
            <ScreenHeader title="My music" />

            {shouldAddToHomeScreen() && (
              <Text style={styles.warning}>
                Before adding songs, tap Share, then Add to Home Screen, and open VibeLane from there.
                Songs added in this tab won’t move across, and Safari may clear them.
              </Text>
            )}

            <View style={styles.block}>
              <Text style={styles.label}>Language of the songs you’re adding</Text>
              <View role="group" aria-label="Language of the songs you’re adding" style={styles.wrap}>
                <Chip label="Mixed" selected={importLanguage === null} onPress={() => setImportLanguage(null)} />
                {region.languages.map((language) => (
                  <Chip
                    key={language}
                    label={LANGUAGE_NAMES[language]}
                    selected={importLanguage === language}
                    onPress={() => setImportLanguage(language)}
                  />
                ))}
              </View>
              <View style={styles.wrap}>
                <Button label="Add songs" disabled={progress !== null} onPress={() => void addMusic('files')} />
                {canPickFolder() && (
                  <Button
                    label="Add a folder"
                    variant="secondary"
                    disabled={progress !== null}
                    onPress={() => void addMusic('folder')}
                  />
                )}
                {progress && <Button label="Stop" variant="secondary" onPress={library.cancelImport} />}
              </View>
              <Text role="status" style={styles.body}>
                {progress
                  ? `Checking tempo and energy: ${progress.done} of ${progress.total}`
                  : result
                    ? [
                        `Added ${plural(result.added, 'song')}.`,
                        result.duplicates > 0 && `${result.duplicates} already here.`,
                        result.unplayable > 0 && `${result.unplayable} can’t be played in this browser.`,
                        result.full && 'This browser is out of space, so the rest were not added.',
                      ]
                        .filter(Boolean)
                        .join(' ')
                    : 'Songs are copied into this browser and never uploaded.'}
              </Text>
              {library.storageFailed && (
                <Text role="alert" style={styles.warning}>
                  This browser blocked song storage. Private windows often do this, so try a normal window.
                </Text>
              )}
            </View>

            {songs.length > 0 && (
              <View style={styles.block}>
                <TextInput
                  aria-label="Search your music"
                  placeholder="Search by song, artist or folder"
                  placeholderTextColor={colors.textMuted}
                  value={search}
                  onChangeText={setSearch}
                  style={styles.search}
                />
                <View role="group" aria-label="Show" style={styles.wrap}>
                  {FILTERS.map(({ value, label }) => (
                    <Chip key={value} label={label} selected={filter === value} onPress={() => setFilter(value)} />
                  ))}
                </View>
                <View style={styles.wrap}>
                  <Chip
                    label={allShownSelected ? 'Clear selection' : `Select ${plural(shown.length, 'song')}`}
                    selected={false}
                    onPress={() => setSelection(allShownSelected ? new Set() : new Set(shown.map((s) => s.id)))}
                  />
                </View>
              </View>
            )}

            {selection.size > 0 && (
              <View style={styles.bulk}>
                <Text style={styles.label}>Change {plural(selection.size, 'selected song')}</Text>
                <View role="group" aria-label="Set vibe" style={styles.wrap}>
                  {ROAD_STATES.map((roadState) => (
                    <Chip
                      key={roadState}
                      label={ROAD_STATE_INFO[roadState].name}
                      description={`Set selected songs to ${ROAD_STATE_INFO[roadState].name}`}
                      selected
                      panel={region.signs[roadState].panel}
                      ink={region.signs[roadState].ink}
                      onPress={() => labelSongs(selection, { roadState })}
                    />
                  ))}
                </View>
                <View role="group" aria-label="Set language" style={styles.wrap}>
                  {region.languages.map((language) => (
                    <Chip
                      key={language}
                      label={LANGUAGE_NAMES[language]}
                      description={`Set selected songs to ${LANGUAGE_NAMES[language]}`}
                      selected={false}
                      onPress={() => labelSongs(selection, { language })}
                    />
                  ))}
                </View>
                <View style={styles.wrap}>
                  <Chip
                    label={confirmingRemoval ? `Yes, remove ${plural(selection.size, 'song')}` : 'Remove from VibeLane'}
                    selected={confirmingRemoval}
                    panel={colors.warning}
                    onPress={removeSelected}
                  />
                </View>
                <Text style={styles.body}>Removing a song here doesn’t touch your original file.</Text>
              </View>
            )}
          </View>
        }
        ListEmptyComponent={
          library.ready ? (
            <Text style={styles.body}>
              {songs.length > 0
                ? 'No songs match. Try another search or filter.'
                : 'No songs yet. Add MP3, M4A, WAV, FLAC or OGG files. Songs downloaded inside Spotify, Apple Music or YouTube Music are locked to those apps.'}
            </Text>
          ) : undefined
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, width: '100%', maxWidth: 960, alignSelf: 'center' },
  header: { gap: spacing.lg, paddingBottom: spacing.md },
  block: { gap: spacing.sm },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  label: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 26, color: colors.text },
  body: { fontFamily: fonts.regular, fontSize: 18, lineHeight: 26, color: colors.textMuted },
  warning: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 26, color: colors.warning },
  search: {
    minHeight: 56,
    paddingHorizontal: spacing.md,
    borderRadius: radius.sm,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    fontFamily: fonts.regular,
    fontSize: 18,
    color: colors.text,
  },
  bulk: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
});
