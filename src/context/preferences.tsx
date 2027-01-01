import { createContext, use, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';

import { detectCurrentRegion } from '@/constants/regions';
import { defaultPreferences, loadPreferences, savePreferences } from '@/storage/preferences';
import type { UserPreferences } from '@/types';

interface PreferencesContextValue {
  preferences: UserPreferences;
  /** False until saved choices have been read. */
  ready: boolean;
  /** True if the last save was refused, so choices will be lost on refresh. */
  saveFailed: boolean;
  updatePreferences: (changes: Partial<UserPreferences>) => void;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState<UserPreferences>(() =>
    defaultPreferences(detectCurrentRegion()),
  );
  const [ready, setReady] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  // Holds the newest value so quick successive updates never overwrite each other.
  const latest = useRef(preferences);

  useEffect(() => {
    let active = true;
    void loadPreferences().then((saved) => {
      if (!active) return;
      latest.current = saved;
      setPreferences(saved);
      setReady(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const updatePreferences = useCallback((changes: Partial<UserPreferences>) => {
    const next = { ...latest.current, ...changes };
    latest.current = next;
    setPreferences(next);
    void savePreferences(next).then((saved) => setSaveFailed(!saved));
  }, []);

  const value = useMemo(
    () => ({ preferences, ready, saveFailed, updatePreferences }),
    [preferences, ready, saveFailed, updatePreferences],
  );

  return <PreferencesContext value={value}>{children}</PreferencesContext>;
}

export function usePreferences(): PreferencesContextValue {
  const value = use(PreferencesContext);
  if (!value) throw new Error('usePreferences must be used inside PreferencesProvider');
  return value;
}
