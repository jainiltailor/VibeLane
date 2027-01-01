import type { RoadState, Track } from '@/types';

function track(
  id: string,
  title: string,
  roadState: RoadState,
  bpm: number,
  energy: number,
  durationSeconds: number,
): Track {
  return {
    id: `free:${id}`,
    title,
    artist: 'VibeLane',
    origin: 'free-tracks',
    language: 'instrumental',
    roadState,
    bpm,
    energy,
    durationSeconds,
  };
}

/** Original instrumentals made by tools/make_tracks.py, so they need no licence. */
export const FREE_TRACKS: readonly Track[] = [
  track('slow-rain', 'Slow Rain', 'calm', 70, 0.1, 85),
  track('window-seat', 'Window Seat', 'calm', 76, 0.15, 91),
  track('amber-lights', 'Amber Lights', 'calm', 82, 0.25, 84),
  track('ring-road', 'Ring Road', 'groove', 96, 0.45, 83),
  track('green-wave', 'Green Wave', 'groove', 102, 0.5, 87),
  track('second-exit', 'Second Exit', 'groove', 108, 0.55, 83),
  track('clear-ahead', 'Clear Ahead', 'beat', 120, 0.75, 83),
  track('night-miles', 'Night Miles', 'beat', 124, 0.8, 88),
  track('fast-lane', 'Fast Lane', 'beat', 128, 0.9, 85),
];

export const FREE_TRACK_FILES: Readonly<Record<string, number>> = {
  'free:slow-rain': require('../../assets/music/slow-rain.mp3'),
  'free:window-seat': require('../../assets/music/window-seat.mp3'),
  'free:amber-lights': require('../../assets/music/amber-lights.mp3'),
  'free:ring-road': require('../../assets/music/ring-road.mp3'),
  'free:green-wave': require('../../assets/music/green-wave.mp3'),
  'free:second-exit': require('../../assets/music/second-exit.mp3'),
  'free:clear-ahead': require('../../assets/music/clear-ahead.mp3'),
  'free:night-miles': require('../../assets/music/night-miles.mp3'),
  'free:fast-lane': require('../../assets/music/fast-lane.mp3'),
};
