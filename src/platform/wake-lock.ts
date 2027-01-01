import { useEffect } from 'react';

/** Keeps the screen on while `active`. Browsers drop the lock when hidden, so it is taken again. */
export function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active || typeof navigator === 'undefined' || !('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let finished = false;

    async function request() {
      if (document.visibilityState !== 'visible') return;
      try {
        const granted = await navigator.wakeLock.request('screen');
        if (finished) void granted.release();
        else lock = granted;
      } catch {
        // Refused, for example in low-power mode. The app works, but the screen may dim.
      }
    }

    void request();
    document.addEventListener('visibilitychange', request);
    return () => {
      finished = true;
      document.removeEventListener('visibilitychange', request);
      void lock?.release();
    };
  }, [active]);
}
