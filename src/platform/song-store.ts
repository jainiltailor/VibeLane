import type { Song } from '@/types';

const DATABASE = 'vibelane';
const SONGS = 'songs';
/** Kept apart from the details, so listing thousands of songs doesn't load their audio. */
const FILES = 'files';

let opening: Promise<IDBDatabase> | null = null;

function openDatabase(): Promise<IDBDatabase> {
  opening ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(SONGS, { keyPath: 'id' });
      request.result.createObjectStore(FILES);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  }).catch((error: unknown) => {
    opening = null;
    throw error;
  });
  return opening;
}

async function run<T = void>(
  stores: string[],
  mode: IDBTransactionMode,
  work: (transaction: IDBTransaction) => IDBRequest<T> | void,
): Promise<T> {
  const database = await openDatabase();
  return new Promise<T>((resolve, reject) => {
    const transaction = database.transaction(stores, mode);
    const request = work(transaction);
    transaction.oncomplete = () => resolve(request?.result as T);
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}

export async function listSongs(): Promise<Song[]> {
  const songs = await run<Song[]>([SONGS], 'readonly', (t) => t.objectStore(SONGS).getAll());
  return songs.sort((a, b) => a.addedAt - b.addedAt);
}

export function saveSong(song: Song, file: Blob): Promise<void> {
  return run([SONGS, FILES], 'readwrite', (t) => {
    t.objectStore(SONGS).put(song);
    t.objectStore(FILES).put(file, song.id);
  });
}

export function updateSongs(songs: readonly Song[]): Promise<void> {
  return run([SONGS], 'readwrite', (t) => {
    for (const song of songs) t.objectStore(SONGS).put(song);
  });
}

export function deleteSongs(ids: readonly string[]): Promise<void> {
  return run([SONGS, FILES], 'readwrite', (t) => {
    for (const id of ids) {
      t.objectStore(SONGS).delete(id);
      t.objectStore(FILES).delete(id);
    }
  });
}

export async function readSongFile(id: string): Promise<Blob> {
  const file = await run<Blob | undefined>([FILES], 'readonly', (t) => t.objectStore(FILES).get(id));
  if (!file) throw new Error('Song file is missing');
  return file;
}

/** Asks the browser not to clear the songs when space runs low. */
export async function keepSongs(): Promise<void> {
  try {
    await navigator.storage?.persist?.();
  } catch {
    // Optional. Songs still save without it.
  }
}
