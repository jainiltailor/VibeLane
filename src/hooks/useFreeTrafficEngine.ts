import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { speedBands } from '@/constants/road-states';
import { createSpeedReader } from '@/engine/gps-speed';
import {
  advanceTraffic,
  DRIVING_TIMING,
  INITIAL_TRAFFIC,
  pendingChange,
  SIMULATOR_TIMING,
} from '@/engine/traffic';
import { isHandheld, watchGps } from '@/platform/gps';
import type { GpsStatus, RegionId, RoadState, SpeedSource, TrafficState } from '@/types';

const TICK_MS = 1_000;
/** A reading older than this no longer describes the car's speed. */
const STALE_MS = 10_000;

export interface TrafficControls {
  setSource: (source: SpeedSource) => void;
  /** Must be called from a tap, because the browser asks for permission. */
  startGps: () => void;
  setSimulatedMph: (mph: number) => void;
  setLockedState: (state: RoadState | null) => void;
}

/** Works out the road state from free GPS speed, or from the simulator. */
export function useFreeTrafficEngine(region: RegionId): TrafficState & TrafficControls {
  const [source, setSourceValue] = useState<SpeedSource>(() => (isHandheld() ? 'gps' : 'simulator'));
  const [gpsStatus, setGpsStatus] = useState<GpsStatus>('off');
  const [speedMph, setSpeedMph] = useState<number | null>(() => (isHandheld() ? null : 0));
  const [lockedState, setLockedState] = useState<RoadState | null>(null);
  const [engine, setEngine] = useState(INITIAL_TRAFFIC);

  const reading = useRef({ mph: 0, at: 0 });
  const simulatedMph = useRef(0);
  const stopWatching = useRef<(() => void) | null>(null);

  const bands = useMemo(() => speedBands(region), [region]);
  const timing = source === 'simulator' ? SIMULATOR_TIMING : DRIVING_TIMING;

  const stopGps = useCallback(() => {
    stopWatching.current?.();
    stopWatching.current = null;
    setGpsStatus('off');
  }, []);

  const startGps = useCallback(() => {
    stopWatching.current?.();
    setGpsStatus('waiting');
    const readSpeed = createSpeedReader();
    stopWatching.current = watchGps((fix) => {
      const mph = readSpeed(fix);
      if (mph === null) return;
      reading.current = { mph, at: Date.now() };
      setSpeedMph(mph);
      setGpsStatus('live');
    }, setGpsStatus);
  }, []);

  const setSource = useCallback(
    (next: SpeedSource) => {
      stopGps();
      setSourceValue(next);
      setEngine(INITIAL_TRAFFIC);
      setSpeedMph(next === 'simulator' ? simulatedMph.current : null);
      if (next === 'gps') startGps();
    },
    [startGps, stopGps],
  );

  const setSimulatedMph = useCallback((mph: number) => {
    simulatedMph.current = mph;
    setSpeedMph(mph);
  }, []);

  useEffect(() => () => stopWatching.current?.(), []);

  // A steady speed sends no new events, so time has to be counted here.
  useEffect(() => {
    if (source === 'gps' && gpsStatus !== 'live') return;

    function tick() {
      const now = Date.now();
      if (source === 'simulator') {
        setEngine((state) => advanceTraffic(state, simulatedMph.current, now, bands, timing));
        return;
      }
      const { mph, at } = reading.current;
      if (now - at > STALE_MS) {
        // Keep the last road state until the signal returns.
        setSpeedMph(null);
        setGpsStatus('waiting');
        return;
      }
      setEngine((state) => advanceTraffic(state, mph, now, bands, timing));
    }

    tick();
    const timer = setInterval(tick, TICK_MS);
    return () => clearInterval(timer);
  }, [source, gpsStatus, bands, timing]);

  const detectedState = engine.roadState ?? 'groove';
  return useMemo(
    () => ({
      roadState: lockedState ?? detectedState,
      detectedState,
      speedMph,
      source,
      gpsStatus,
      lockedState,
      pending: lockedState ? null : pendingChange(engine, timing),
      setSource,
      startGps,
      setSimulatedMph,
      setLockedState,
    }),
    [lockedState, detectedState, speedMph, source, gpsStatus, engine, timing, setSource, startGps, setSimulatedMph],
  );
}
