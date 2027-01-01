import { createContext, use } from 'react';
import type { ReactNode } from 'react';

import { usePreferences } from '@/context/preferences';
import { useFreeTrafficEngine } from '@/hooks/useFreeTrafficEngine';

type TrafficContextValue = ReturnType<typeof useFreeTrafficEngine>;

const TrafficContext = createContext<TrafficContextValue | null>(null);

export function TrafficProvider({ children }: { children: ReactNode }) {
  const { preferences } = usePreferences();
  const traffic = useFreeTrafficEngine(preferences.region);
  return <TrafficContext value={traffic}>{children}</TrafficContext>;
}

export function useTraffic(): TrafficContextValue {
  const value = use(TrafficContext);
  if (!value) throw new Error('useTraffic must be used inside TrafficProvider');
  return value;
}
