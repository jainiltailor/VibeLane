import type { DriverSeat, Language, RegionId, RoadState, SpeedUnit, UserPreferences } from '@/types';

interface SignColor {
  panel: string;
  ink: string;
}

export interface Region {
  name: string;
  speedUnit: SpeedUnit;
  driverSeat: DriverSeat;
  /** Traffic bands in the region's own unit. Below `calmBelow` is heavy, above `beatAbove` is open. */
  calmBelow: number;
  beatAbove: number;
  /** What drivers there call a fast, open road. */
  openRoad: string;
  /** Loosely follows local road sign colours. Calm is always amber, for slow traffic. */
  signs: Record<RoadState, SignColor>;
  /** The order languages are offered in. */
  languages: readonly Language[];
  defaultLanguages: readonly Language[];
}

const AMBER: SignColor = { panel: '#F2B632', ink: '#14171A' };
const GREEN: SignColor = { panel: '#00703C', ink: '#FFFFFF' };
const BLUE: SignColor = { panel: '#0B5CAD', ink: '#FFFFFF' };

/** Green main roads, blue motorways or expressways. */
const GREEN_THEN_BLUE = { calm: AMBER, groove: GREEN, beat: BLUE };

const EUROPEAN_ORDER: readonly Language[] = [
  'english', 'spanish', 'hindi', 'punjabi', 'gujarati', 'instrumental',
];

export const REGIONS: Record<RegionId, Region> = {
  india: {
    name: 'India',
    speedUnit: 'kmh',
    driverSeat: 'right',
    calmBelow: 20,
    beatAbove: 60,
    openRoad: 'Open highway',
    signs: GREEN_THEN_BLUE,
    languages: ['hindi', 'gujarati', 'punjabi', 'english', 'instrumental', 'spanish'],
    defaultLanguages: ['hindi', 'english'],
  },
  uk: {
    name: 'United Kingdom',
    speedUnit: 'mph',
    driverSeat: 'right',
    calmBelow: 15,
    beatAbove: 45,
    openRoad: 'Open motorway',
    signs: GREEN_THEN_BLUE,
    languages: ['english', 'punjabi', 'hindi', 'gujarati', 'spanish', 'instrumental'],
    defaultLanguages: ['english'],
  },
  us: {
    name: 'United States',
    speedUnit: 'mph',
    driverSeat: 'left',
    calmBelow: 15,
    beatAbove: 45,
    openRoad: 'Open freeway',
    // US freeway signs are green, so green means open road here.
    signs: { calm: AMBER, groove: BLUE, beat: GREEN },
    languages: ['english', 'spanish', 'hindi', 'punjabi', 'gujarati', 'instrumental'],
    defaultLanguages: ['english'],
  },
  europe: {
    name: 'Europe',
    speedUnit: 'kmh',
    driverSeat: 'left',
    calmBelow: 25,
    beatAbove: 70,
    openRoad: 'Open motorway',
    signs: GREEN_THEN_BLUE,
    languages: EUROPEAN_ORDER,
    defaultLanguages: ['english'],
  },
  other: {
    name: 'Somewhere else',
    speedUnit: 'kmh',
    driverSeat: 'left',
    calmBelow: 25,
    beatAbove: 70,
    openRoad: 'Open road',
    signs: GREEN_THEN_BLUE,
    languages: EUROPEAN_ORDER,
    defaultLanguages: ['english'],
  },
};

export const REGION_IDS: readonly RegionId[] = ['india', 'uk', 'us', 'europe', 'other'];

const INDIA_ZONES = new Set(['Asia/Kolkata', 'Asia/Calcutta']);
const UK_ZONES = new Set([
  'Europe/London', 'Europe/Belfast', 'Europe/Jersey', 'Europe/Guernsey', 'Europe/Isle_of_Man', 'GB',
]);
const US_ZONES = new Set([
  'America/New_York', 'America/Detroit', 'America/Chicago', 'America/Menominee', 'America/Denver',
  'America/Boise', 'America/Phoenix', 'America/Los_Angeles', 'America/Anchorage', 'America/Juneau',
  'America/Sitka', 'America/Metlakatla', 'America/Yakutat', 'America/Nome', 'America/Adak',
  'America/Puerto_Rico', 'Pacific/Honolulu', 'America/Indianapolis', 'America/Louisville',
]);
const US_ZONE_PREFIXES = ['US/', 'America/Indiana/', 'America/Kentucky/', 'America/North_Dakota/'];

/** Places outside the UK and India that drive on the left, so the driver sits on the right. */
const LEFT_TRAFFIC_ZONES = new Set([
  'Europe/Dublin', 'Europe/Malta', 'Asia/Nicosia', 'Europe/Nicosia', 'Asia/Famagusta',
  'Pacific/Auckland', 'Asia/Tokyo', 'Asia/Singapore', 'Asia/Hong_Kong', 'Asia/Macau',
  'Asia/Kuala_Lumpur', 'Asia/Kuching', 'Asia/Bangkok', 'Asia/Jakarta', 'Asia/Makassar',
  'Asia/Jayapura', 'Asia/Brunei', 'Asia/Colombo', 'Asia/Dhaka', 'Asia/Kathmandu', 'Asia/Katmandu',
  'Asia/Karachi', 'Asia/Thimphu', 'Indian/Mauritius', 'Indian/Maldives', 'Pacific/Fiji',
  'Africa/Johannesburg', 'Africa/Nairobi', 'Africa/Kampala', 'Africa/Dar_es_Salaam',
  'Africa/Harare', 'Africa/Lusaka', 'Africa/Maputo', 'Africa/Gaborone', 'Africa/Windhoek',
  'Africa/Blantyre', 'Africa/Maseru', 'Africa/Mbabane', 'America/Jamaica', 'America/Barbados',
  'America/Port_of_Spain', 'America/Guyana', 'America/Nassau',
]);

export interface DetectedRegion {
  region: RegionId;
  driverSeat: DriverSeat;
}

/** Works out the region from the device's time zone. Needs no location permission or internet. */
export function detectRegion(timeZone: string): DetectedRegion {
  let region: RegionId = 'other';
  if (INDIA_ZONES.has(timeZone)) region = 'india';
  else if (UK_ZONES.has(timeZone)) region = 'uk';
  else if (US_ZONES.has(timeZone) || US_ZONE_PREFIXES.some((p) => timeZone.startsWith(p))) region = 'us';
  else if (timeZone.startsWith('Europe/') || timeZone === 'Asia/Nicosia') region = 'europe';

  const leftTraffic = LEFT_TRAFFIC_ZONES.has(timeZone) || timeZone.startsWith('Australia/');
  return { region, driverSeat: leftTraffic ? 'right' : REGIONS[region].driverSeat };
}

export function detectCurrentRegion(): DetectedRegion {
  return detectRegion(Intl.DateTimeFormat().resolvedOptions().timeZone ?? '');
}

/** The settings that should follow when the driver changes region. */
export function settingsForRegion(
  region: RegionId,
  detected: DetectedRegion = detectCurrentRegion(),
): Pick<UserPreferences, 'region' | 'speedUnit' | 'driverSeat' | 'ignoredRegion'> {
  return {
    region,
    speedUnit: REGIONS[region].speedUnit,
    driverSeat: region === detected.region ? detected.driverSeat : REGIONS[region].driverSeat,
    // Choosing a different region on purpose means the detected one should not be suggested.
    ignoredRegion: region === detected.region ? null : detected.region,
  };
}
