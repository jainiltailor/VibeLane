import { analyseSamples, guessRoadState } from '@/engine/analyse-audio';
import type { AudioAnalysis } from '@/engine/analyse-audio';
import type { Language, Song } from '@/types';

const ANALYSIS_RATE = 22_050;
const CLIP_SECONDS = 60;
/** Decoding a file this large could use up a phone's memory. */
const MAX_ANALYSED_BYTES = 40 * 1024 * 1024;

/** The same file always gets the same id, so importing it twice doesn't add it twice. */
export function songId(file: File): string {
  return `own:${file.name}:${file.size}:${file.lastModified}`;
}

interface Tags {
  title?: string;
  artist?: string;
  bpm?: number;
  durationSeconds?: number;
}

async function readTags(file: File): Promise<Tags> {
  try {
    const { parseBlob } = await import('music-metadata');
    const { common, format } = await parseBlob(file, { skipCovers: true });
    return {
      title: common.title,
      artist: common.artist,
      bpm: common.bpm,
      durationSeconds: format.duration,
    };
  } catch {
    return {};
  }
}

/** Decodes the file and measures a minute from the middle, where the song is in full flow. */
async function analyseFile(file: File): Promise<(AudioAnalysis & { durationSeconds: number }) | null> {
  if (file.size > MAX_ANALYSED_BYTES) return null;
  const context = new OfflineAudioContext(1, 1, ANALYSIS_RATE);
  const audio = await context.decodeAudioData(await file.arrayBuffer());

  const clip = Math.min(audio.length, CLIP_SECONDS * audio.sampleRate);
  const start = Math.floor((audio.length - clip) / 2);
  const mono = new Float32Array(clip);
  for (let channel = 0; channel < audio.numberOfChannels; channel++) {
    const data = audio.getChannelData(channel);
    for (let i = 0; i < clip; i++) {
      mono[i] = (mono[i] ?? 0) + (data[start + i] ?? 0) / audio.numberOfChannels;
    }
  }
  return { ...analyseSamples(mono, audio.sampleRate), durationSeconds: audio.duration };
}

/** True if the browser can actually play this file, whatever its name says. */
function canPlay(file: File): Promise<boolean> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const audio = new Audio();
    const finish = (playable: boolean) => {
      clearTimeout(timer);
      audio.onloadedmetadata = null;
      audio.onerror = null;
      audio.removeAttribute('src');
      URL.revokeObjectURL(url);
      resolve(playable);
    };
    const timer = setTimeout(() => finish(false), 10_000);
    audio.onloadedmetadata = () => finish(true);
    audio.onerror = () => finish(false);
    audio.preload = 'metadata';
    audio.src = url;
  });
}

/** Builds a song from a file, or returns null if it can't be played here. */
export async function readSong(file: File, language: Language | null): Promise<Song | null> {
  const tags = await readTags(file);
  const analysis = await analyseFile(file).catch(() => null);
  if (!analysis && !(await canPlay(file))) return null;

  const taggedBpm = tags.bpm && tags.bpm >= 40 && tags.bpm <= 250 ? Math.round(tags.bpm) : null;
  const bpm = taggedBpm ?? analysis?.bpm ?? null;
  const energy = analysis?.energy ?? null;

  return {
    id: songId(file),
    title: tags.title?.trim() || file.name.replace(/\.[^.]+$/, ''),
    artist: tags.artist?.trim() || 'Unknown artist',
    origin: 'my-music',
    language,
    roadState: guessRoadState(bpm, energy),
    bpm,
    energy,
    durationSeconds: analysis?.durationSeconds ?? tags.durationSeconds ?? null,
    fileName: file.name,
    folder: (file.webkitRelativePath ?? '').split('/').slice(0, -1).join('/'),
    sizeBytes: file.size,
    addedAt: Date.now(),
    checked: false,
  };
}
