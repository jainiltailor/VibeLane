import { createContext, use, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';

import { readSong, songId } from '@/platform/read-song';
import { deleteSongs, keepSongs, listSongs, saveSong, updateSongs } from '@/platform/song-store';
import type { Language, Song } from '@/types';

interface ImportProgress {
  done: number;
  total: number;
}

interface ImportResult {
  added: number;
  duplicates: number;
  unplayable: number;
  /** True if the browser ran out of space and the rest were not added. */
  full: boolean;
}

interface LibraryContextValue {
  songs: readonly Song[];
  ready: boolean;
  progress: ImportProgress | null;
  result: ImportResult | null;
  /** True if the browser refused to read or save songs. */
  storageFailed: boolean;
  importFiles: (files: readonly File[], language: Language | null) => Promise<void>;
  cancelImport: () => void;
  labelSongs: (ids: ReadonlySet<string>, changes: Partial<Pick<Song, 'roadState' | 'language'>>) => void;
  removeSongs: (ids: ReadonlySet<string>) => void;
}

const LibraryContext = createContext<LibraryContextValue | null>(null);

export function LibraryProvider({ children }: { children: ReactNode }) {
  const [songs, setSongs] = useState<readonly Song[]>([]);
  const [ready, setReady] = useState(false);
  const [progress, setProgress] = useState<ImportProgress | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [storageFailed, setStorageFailed] = useState(false);
  const latest = useRef<readonly Song[]>([]);
  const importing = useRef(false);
  const cancelled = useRef(false);

  const replaceSongs = useCallback((next: readonly Song[]) => {
    latest.current = next;
    setSongs(next);
  }, []);

  useEffect(() => {
    let active = true;
    listSongs()
      .then((saved) => active && replaceSongs(saved))
      .catch(() => active && setStorageFailed(true))
      .finally(() => active && setReady(true));
    return () => {
      active = false;
      cancelled.current = true;
    };
  }, [replaceSongs]);

  const importFiles = useCallback(
    async (files: readonly File[], language: Language | null) => {
      if (files.length === 0 || importing.current) return;
      importing.current = true;
      cancelled.current = false;
      setResult(null);
      setProgress({ done: 0, total: files.length });
      void keepSongs();

      const known = new Set(latest.current.map((song) => song.id));
      const summary: ImportResult = { added: 0, duplicates: 0, unplayable: 0, full: false };
      // One at a time, because decoding several songs at once can exhaust a phone's memory.
      for (const [index, file] of files.entries()) {
        if (cancelled.current) break;
        if (known.has(songId(file))) {
          summary.duplicates++;
        } else {
          const song = await readSong(file, language).catch(() => null);
          if (!song) {
            summary.unplayable++;
          } else {
            try {
              await saveSong(song, file);
            } catch (error) {
              if (error instanceof DOMException && error.name === 'QuotaExceededError') {
                summary.full = true;
              } else {
                setStorageFailed(true);
              }
              break;
            }
            known.add(song.id);
            summary.added++;
            replaceSongs([...latest.current, song]);
          }
        }
        setProgress({ done: index + 1, total: files.length });
      }
      importing.current = false;
      setProgress(null);
      setResult(summary);
    },
    [replaceSongs],
  );

  const cancelImport = useCallback(() => {
    cancelled.current = true;
  }, []);

  const labelSongs = useCallback<LibraryContextValue['labelSongs']>(
    (ids, changes) => {
      const changed: Song[] = [];
      const next = latest.current.map((song) => {
        if (!ids.has(song.id)) return song;
        const updated = { ...song, ...changes, checked: song.checked || changes.roadState !== undefined };
        changed.push(updated);
        return updated;
      });
      replaceSongs(next);
      updateSongs(changed).catch(() => setStorageFailed(true));
    },
    [replaceSongs],
  );

  const removeSongs = useCallback(
    (ids: ReadonlySet<string>) => {
      replaceSongs(latest.current.filter((song) => !ids.has(song.id)));
      deleteSongs([...ids]).catch(() => setStorageFailed(true));
    },
    [replaceSongs],
  );

  const value = useMemo(
    () => ({
      songs, ready, progress, result, storageFailed,
      importFiles, cancelImport, labelSongs, removeSongs,
    }),
    [songs, ready, progress, result, storageFailed, importFiles, cancelImport, labelSongs, removeSongs],
  );
  return <LibraryContext value={value}>{children}</LibraryContext>;
}

export function useLibrary(): LibraryContextValue {
  const value = use(LibraryContext);
  if (!value) throw new Error('useLibrary must be used inside LibraryProvider');
  return value;
}
