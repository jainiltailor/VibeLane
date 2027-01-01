import { analyseSamples, guessRoadState } from '@/engine/analyse-audio';

const RATE = 22_050;

/** A drum on every beat (louder on the first of four) over a steady note. */
function drums(bpm: number, hitLevel: number, seconds = 40): Float32Array {
  const samples = new Float32Array(RATE * seconds);
  const beat = (60 / bpm) * RATE;
  for (let i = 0; i < samples.length; i++) {
    const sinceBeat = i % beat;
    const accent = Math.floor(i / beat) % 4 === 0 ? 1 : 0.7;
    const hit = Math.sin((2 * Math.PI * 70 * i) / RATE) * Math.exp(-sinceBeat / (RATE * 0.05));
    samples[i] = hitLevel * accent * hit + 0.05 * Math.sin((2 * Math.PI * 220 * i) / RATE);
  }
  return samples;
}

describe('analyseSamples', () => {
  it.each([90, 105, 128])('finds %d bpm', (bpm) => {
    const found = analyseSamples(drums(bpm, 0.6), RATE).bpm;
    expect(Math.abs((found ?? 0) - bpm)).toBeLessThanOrEqual(1);
  });

  it('rates punchy music above soft music', () => {
    const punchy = analyseSamples(drums(120, 0.8), RATE).energy;
    const soft = analyseSamples(drums(120, 0.01), RATE).energy;
    expect(punchy).toBeGreaterThan(soft + 0.2);
  });

  it('copes with silence and very short clips', () => {
    expect(analyseSamples(new Float32Array(RATE * 40), RATE).bpm).toBeNull();
    expect(analyseSamples(new Float32Array(100), RATE).bpm).toBeNull();
  });
});

describe('guessRoadState', () => {
  it.each([
    [72, 0.2, 'calm'],
    [100, 0.5, 'groove'],
    [128, 0.8, 'beat'],
    [null, 0.1, 'calm'],
    [null, null, 'groove'],
    [130, null, 'beat'],
  ] as const)('%s bpm at energy %s is %s', (bpm, energy, expected) => {
    expect(guessRoadState(bpm, energy)).toBe(expected);
  });
});
