"""Generates VibeLane's built-in instrumental tracks.

Every note is created here, so the tracks need no licence or download.
Needs Python 3, numpy and ffmpeg. Run: python tools/make_tracks.py
"""
import subprocess
from pathlib import Path

import numpy as np

RATE = 44100
OUT = Path(__file__).resolve().parent.parent / "assets" / "music"

# Chords as semitones above the root, one chord per bar.
WARM = [(0, 4, 7, 11), (9, 12, 16, 19), (5, 9, 12, 16), (7, 11, 14, 17)]
DUSK = [(0, 3, 7, 10), (8, 12, 15, 19), (3, 7, 10, 14), (10, 14, 17, 20)]
LIFT = [(5, 9, 12, 16), (7, 11, 14, 17), (9, 12, 16, 19), (0, 4, 7, 11)]
PENTATONIC = {id(WARM): (0, 2, 4, 7, 9), id(DUSK): (0, 3, 5, 7, 10), id(LIFT): (0, 2, 4, 7, 9)}

# file name, road state, bpm, root note (MIDI), chords, seed
TRACKS = [
    ("slow-rain", "calm", 70, 48, WARM, 11),
    ("window-seat", "calm", 76, 45, DUSK, 23),
    ("amber-lights", "calm", 82, 50, WARM, 37),
    ("ring-road", "groove", 96, 45, DUSK, 41),
    ("green-wave", "groove", 102, 48, LIFT, 53),
    ("second-exit", "groove", 108, 43, DUSK, 67),
    ("clear-ahead", "beat", 120, 45, LIFT, 71),
    ("night-miles", "beat", 124, 41, DUSK, 83),
    ("fast-lane", "beat", 128, 48, LIFT, 97),
]


def hz(note):
    return 440 * 2 ** ((note - 69) / 12)


def lowpass(x, cutoff):
    spectrum = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / RATE)
    return np.fft.irfft(spectrum / np.sqrt(1 + (f / cutoff) ** 4), len(x))


def highpass(x, cutoff):
    return x - lowpass(x, cutoff)


def envelope(n, attack, release):
    t = np.arange(n) / RATE
    return np.minimum(1, t / attack) * np.minimum(1, np.maximum(0, (n / RATE - t) / release))


def pad(notes, seconds, bright):
    n = int(seconds * RATE)
    t = np.arange(n) / RATE
    out = np.zeros((2, n))
    for i, note in enumerate(notes):
        for detune, side in ((-0.06, 0), (0.06, 1)):
            f = hz(note + detune)
            wave = sum(np.sin(2 * np.pi * f * k * t + i + k) / k ** bright for k in range(1, 7))
            out[side] += wave
            out[1 - side] += wave * 0.4
    return out * envelope(n, 0.25, 0.4) / len(notes)


def keys(note, seconds, tone):
    n = int(seconds * RATE)
    t = np.arange(n) / RATE
    f = hz(note)
    body = np.sin(2 * np.pi * f * t + tone * np.exp(-5 * t) * np.sin(2 * np.pi * f * 2 * t))
    return body * np.exp(-2.6 * t) * envelope(n, 0.004, 0.05)


def bass(note, seconds, drive):
    n = int(seconds * RATE)
    t = np.arange(n) / RATE
    f = hz(note)
    wave = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(4 * np.pi * f * t)
    return np.tanh(wave * drive) * envelope(n, 0.008, 0.06)


def kick(strength):
    t = np.arange(int(0.32 * RATE)) / RATE
    return strength * np.sin(2 * np.pi * (48 * t + 9 * (1 - np.exp(-22 * t)) / 2.2)) * np.exp(-11 * t)


def snare(rng, soft):
    n = int(0.22 * RATE)
    t = np.arange(n) / RATE
    noise = highpass(rng.standard_normal(n), 1400)
    if soft:
        noise = lowpass(noise, 4500)
    return 0.45 * noise * np.exp(-20 * t) + 0.3 * np.sin(2 * np.pi * 185 * t) * np.exp(-26 * t)


def hat(rng, length):
    n = int(length * RATE)
    return highpass(rng.standard_normal(n), 7000) * np.exp(-np.arange(n) / RATE * (4.5 / length))


def make(state, bpm, root, chords, seed):
    rng = np.random.default_rng(seed)
    beat = 60 / bpm
    bars = int(round(84 / (4 * beat) / 4)) * 4
    total = int((bars * 4 * beat + 2.5) * RATE)
    music, drums = np.zeros((2, total)), np.zeros((2, total))
    swing = {"calm": 0.10, "groove": 0.07, "beat": 0.0}[state] * beat

    def add(bus, sound, at, gain=1.0, pan=0.0):
        i = int(at * RATE)
        sound = np.atleast_2d(sound)
        if sound.shape[0] == 1:
            sound = np.vstack([sound * (1 - max(0, pan)), sound * (1 + min(0, pan))])
        end = min(total, i + sound.shape[1])
        if i < total:
            bus[:, i:end] += gain * sound[:, : end - i]

    scale = PENTATONIC[id(chords)]
    motif = [(int(rng.integers(0, 16)), int(rng.integers(0, 5)), 12 * int(rng.integers(0, 2))) for _ in range(6)]
    answer = [(step, (degree + 2) % 5, octave) for step, degree, octave in motif[:4]]
    k, s, sh, oh = kick(1.0), snare(rng, state == "calm"), hat(rng, 0.05), hat(rng, 0.16)

    for bar in range(bars):
        start = bar * 4 * beat
        chord = chords[bar % 4]
        section = bar / bars
        full = 4 <= bar < bars - 4 and not (bars // 2 <= bar < bars // 2 + 2)

        add(music, pad([root + 12 + c for c in chord], 4 * beat + 0.3, 1.9 if state == "beat" else 2.5), start, 0.16)

        # Bass
        if bar >= 2:
            low = root + chord[0] - (12 if chord[0] > 5 else 0)
            pattern = {"calm": [(0, 1.8), (2.5, 1.2)], "groove": [(0, 0.7), (0.75, 0.4), (1.5, 0.7), (2.5, 0.5), (3.25, 0.6)],
                       "beat": [(b + 0.5, 0.42) for b in range(4)]}[state]
            for at, length in pattern:
                add(music, bass(low, length * beat, 1.1 if state == "calm" else 1.7), start + at * beat, 0.26)

        # Drums
        kicks = {"calm": [0, 2.5], "groove": [0, 1.75, 2.5], "beat": [0, 1, 2, 3]}[state]
        if bar >= 2 and bar < bars - 2:
            for at in kicks:
                add(drums, k, start + at * beat, {"calm": 0.42, "groove": 0.62, "beat": 0.72}[state])
        if full:
            for at in (1, 3):
                add(drums, s, start + at * beat, {"calm": 0.20, "groove": 0.34, "beat": 0.36}[state])
            for step in range(8 if state != "beat" else 16):
                size = 0.5 if state != "beat" else 0.25
                off = swing if step % 2 else 0
                level = {"calm": 0.045, "groove": 0.08, "beat": 0.07}[state] * (0.7 + 0.5 * rng.random())
                add(drums, sh, start + step * size * beat + off, level, 0.3)
            if state == "beat":
                for b in range(4):
                    add(drums, oh, start + (b + 0.5) * beat, 0.10, -0.2)

        # Chord stabs or arpeggio
        if state == "calm":
            for i, c in enumerate(chord):
                add(music, keys(root + 24 + c, 2.2, 1.2), start + i * 0.5 * beat + swing * (i % 2), 0.10, (i - 1.5) / 4)
        elif bar >= 4:
            steps = [0.5, 1.5, 2.75, 3.5] if state == "groove" else [i * 0.5 for i in range(8)]
            for i, at in enumerate(steps):
                notes = chord if state == "groove" else [chord[(i * 3) % 4]]
                for c in notes:
                    add(music, keys(root + 24 + c, 0.5, 2.2), start + at * beat, 0.07 if state == "groove" else 0.11, 0.35 * (-1) ** i)

        # Melody: a motif, then an answer, resting in between
        if full and section > 0.15 and bar % 4 != 3:
            for step, degree, octave in motif if bar % 2 == 0 else answer:
                gain = 0.11 if state == "calm" else 0.13
                add(music, keys(root + 24 + octave + scale[degree], 1.1, 3.0 if state == "beat" else 1.6),
                    start + step * 0.25 * beat, gain, 0.15)

    # The music dips slightly under each kick so the rhythm stays clear.
    if state != "calm":
        duck = np.ones(total)
        for b in range(8, (bars - 2) * 4):
            i = int(b * beat * RATE)
            n = int(0.28 * RATE)
            duck[i : i + n] *= 1 - (0.5 if state == "beat" else 0.25) * np.linspace(1, 0, n)[: total - i]
        music *= duck

    # Simple stereo echo for space
    d = int(0.75 * beat * RATE)
    for repeat, gain in ((1, 0.28), (2, 0.14), (3, 0.06)):
        echo = np.zeros_like(music)
        echo[:, d * repeat :] = music[::-1, : total - d * repeat] * gain
        music = music + echo if repeat == 1 else music + echo * 0.6

    tone = {"calm": 3800, "groove": 8000, "beat": 13000}[state]
    mix = np.vstack([lowpass(c, tone) for c in music]) + drums
    fade = int(3 * RATE)
    mix[:, -fade:] *= np.linspace(1, 0, fade) ** 1.5
    mix = np.tanh(mix * 1.3)
    return mix / np.abs(mix).max() * 0.85


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for name, state, bpm, root, chords, seed in TRACKS:
        pcm = (make(state, bpm, root, chords, seed).T * 32767).astype("<i2").tobytes()
        # Every track gets the same average loudness, so the volume never jumps between songs.
        subprocess.run(
            ["ffmpeg", "-y", "-loglevel", "error", "-f", "s16le", "-ar", str(RATE), "-ac", "2", "-i", "-",
             "-af", "loudnorm=I=-16:TP=-1.5:LRA=11", "-ar", str(RATE), "-b:a", "112k", str(OUT / f"{name}.mp3")],
            input=pcm, check=True)
        print(name, state, bpm)


if __name__ == "__main__":
    main()
