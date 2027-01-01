import type { RoadState } from '@/types';

export interface AudioAnalysis {
  bpm: number | null;
  /** 0 is very soft, 1 is very intense. */
  energy: number;
}

const FRAMES_PER_SECOND = 100;
const MIN_BPM = 60;
const MAX_BPM = 180;
/** Most listeners tap along near this tempo, which settles whether a song is, say, 70 or 140. */
const USUAL_BPM = 110;
const SOFT_ENERGY = 0.42;

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

/** Loudness of each short frame, in a low band (drums, bass) and a high band (hats, brightness). */
function measureFrames(samples: Float32Array, sampleRate: number) {
  const hop = Math.round(sampleRate / FRAMES_PER_SECOND);
  const count = Math.floor(samples.length / hop);
  const low = new Float32Array(count);
  const high = new Float32Array(count);
  const lowStep = 1 - Math.exp((-2 * Math.PI * 200) / sampleRate);
  const highStep = 1 - Math.exp((-2 * Math.PI * 2500) / sampleRate);
  let lowBand = 0;
  let belowHigh = 0;
  let total = 0;
  let highTotal = 0;

  for (let frame = 0; frame < count; frame++) {
    let lowSum = 0;
    let highSum = 0;
    for (let i = frame * hop; i < (frame + 1) * hop; i++) {
      const sample = samples[i] ?? 0;
      lowBand += lowStep * (sample - lowBand);
      belowHigh += highStep * (sample - belowHigh);
      const bright = sample - belowHigh;
      lowSum += lowBand * lowBand;
      highSum += bright * bright;
      total += sample * sample;
    }
    low[frame] = Math.sqrt(lowSum / hop);
    high[frame] = Math.sqrt(highSum / hop);
    highTotal += highSum;
  }
  const length = Math.max(1, count * hop);
  return { low, high, rms: Math.sqrt(total / length), highRms: Math.sqrt(highTotal / length) };
}

/** How sharply each frame gets louder than the one before: high at drum hits and note starts. */
function findOnsets(low: Float32Array, high: Float32Array): Float32Array {
  const onsets = new Float32Array(low.length);
  const level = (value: number) => Math.log1p(value * 100);
  for (let i = 2; i < low.length; i++) {
    const rise = (band: Float32Array) => Math.max(0, level(band[i] ?? 0) - level(band[i - 2] ?? 0));
    onsets[i] = rise(low) + 0.5 * rise(high);
  }
  const mean = onsets.reduce((sum, value) => sum + value, 0) / Math.max(1, onsets.length);
  return onsets.map((value) => value - mean);
}

function findTempo(onsets: Float32Array): number | null {
  const longest = Math.ceil((60 / MIN_BPM) * FRAMES_PER_SECOND) * 8;
  if (onsets.length < longest * 2) return null;

  const match = new Float32Array(longest + 2);
  for (let lag = 0; lag < match.length; lag++) {
    let sum = 0;
    for (let i = lag; i < onsets.length; i++) sum += (onsets[i] ?? 0) * (onsets[i - lag] ?? 0);
    match[lag] = sum / (onsets.length - lag);
  }
  const strength = match[0] ?? 0;
  if (strength <= 1e-9) return null;
  const at = (lag: number) => {
    const whole = Math.floor(lag);
    const part = lag - whole;
    return (match[whole] ?? 0) * (1 - part) + (match[whole + 1] ?? 0) * part;
  };

  let bestBpm = 0;
  let bestScore = 0;
  for (let bpm = MIN_BPM; bpm <= MAX_BPM; bpm += 0.5) {
    const beat = (60 / bpm) * FRAMES_PER_SECOND;
    // Music repeats most exactly after one and two bars (four and eight beats), so those count most.
    // That rules out tempos that only line up now and then, such as 4/3 of the real one.
    const fit = 0.5 * at(beat) + 0.5 * at(beat * 2) + 1.5 * at(beat * 4) + 1.5 * at(beat * 8);
    const familiar = Math.exp(-0.5 * (Math.log2(bpm / USUAL_BPM) / 0.55) ** 2);
    if (fit * familiar > bestScore) {
      bestScore = fit * familiar;
      bestBpm = bpm;
    }
  }
  const beat = (60 / bestBpm) * FRAMES_PER_SECOND;
  // No clear pulse, such as speech or slow ambient music.
  if (bestBpm === 0 || at(beat * 4) + at(beat * 2) < 0.1 * strength) return null;
  return Math.round(bestBpm);
}

/** Estimates tempo and intensity from mono samples. About a minute of audio is plenty. */
export function analyseSamples(samples: Float32Array, sampleRate: number): AudioAnalysis {
  const { low, high, rms, highRms } = measureFrames(samples, sampleRate);
  const onsets = findOnsets(low, high);

  const loudness = clamp01((20 * Math.log10(rms + 1e-6) + 32) / 24);
  const brightness = clamp01((highRms / (rms + 1e-6) - 0.05) / 0.35);
  let hits = 0;
  for (const value of onsets) hits += value * value;
  const punch = clamp01((Math.sqrt(hits / Math.max(1, onsets.length)) - 0.12) / 0.36);

  const energy = 0.25 * loudness + 0.25 * brightness + 0.5 * punch;
  const bpm = findTempo(onsets);
  // A soft song that seems fast is almost always a slow one counted twice.
  const counted = bpm !== null && bpm > 115 && energy < SOFT_ENERGY ? Math.round(bpm / 2) : bpm;
  return { bpm: counted, energy };
}

/** A first guess at the vibe, which the driver can correct. */
export function guessRoadState(bpm: number | null, energy: number | null): RoadState {
  if (energy === null) {
    if (bpm === null) return 'groove';
    if (bpm < 85) return 'calm';
    return bpm > 118 ? 'beat' : 'groove';
  }
  const pace = bpm === null ? 0.4 : clamp01((bpm - 70) / 60);
  const score = 0.5 * pace + 0.5 * energy;
  if (score < 0.33) return 'calm';
  return score > 0.62 ? 'beat' : 'groove';
}
