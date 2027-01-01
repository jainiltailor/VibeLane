export type Language = 'english' | 'hindi' | 'gujarati' | 'punjabi' | 'spanish' | 'instrumental';
export type Mood = 'chill' | 'energetic' | 'focus' | 'late-night';
export type MusicSource = 'my-music' | 'free-tracks' | 'both';
export type NavigationApp = 'google-maps' | 'apple-maps';
export type SpeedUnit = 'mph' | 'kmh';
export type RegionId = 'india' | 'uk' | 'us' | 'europe' | 'other';
/** Which side the driver sits on, so controls can go on the side nearest to them. */
export type DriverSeat = 'left' | 'right';

/** Everything the driver chooses. Saved on the device only. */
export interface UserPreferences {
  region: RegionId;
  speedUnit: SpeedUnit;
  driverSeat: DriverSeat;
  /** A detected region the driver chose not to switch to, so they are not asked again. */
  ignoredRegion: RegionId | null;
  /** Empty means any language. */
  languages: Language[];
  mood: Mood;
  musicSource: MusicSource;
  navigationApp: NavigationApp;
  onboardingComplete: boolean;
}

/** What the road feels like, and therefore what kind of music to play. */
export type RoadState = 'calm' | 'groove' | 'beat';

export type SpeedSource = 'gps' | 'simulator';

export type GpsStatus = 'off' | 'waiting' | 'live' | 'denied' | 'unavailable';

export interface TrafficState {
  /** The state the music follows: the locked vibe if there is one, otherwise the detected state. */
  roadState: RoadState;
  /** What the speed suggests, whether or not the vibe is locked. */
  detectedState: RoadState;
  /** Always mph internally. Convert only when showing it. Null when there is no recent reading. */
  speedMph: number | null;
  source: SpeedSource;
  gpsStatus: GpsStatus;
  /** Set when the driver has locked the vibe and automatic switching is off. */
  lockedState: RoadState | null;
  /** A change that will happen if the speed holds. */
  pending: { state: RoadState; seconds: number } | null;
}

export interface Track {
  id: string;
  title: string;
  artist: string;
  origin: 'my-music' | 'free-tracks';
  /** Null until the driver labels it. */
  language: Language | null;
  /** The road state this track suits. Unsorted tracks use 'groove'. */
  roadState: RoadState;
  bpm: number | null;
  /** 0 is very soft, 1 is very intense. Null if it could not be measured. */
  energy: number | null;
  durationSeconds: number | null;
}

/** A track from the driver's own files, stored in this browser. */
export interface Song extends Track {
  origin: 'my-music';
  fileName: string;
  folder: string;
  sizeBytes: number;
  addedAt: number;
  /** True once the driver has set the vibe, so it is no longer a guess. */
  checked: boolean;
}
