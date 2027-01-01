import { Linking } from 'react-native';

import type { NavigationApp } from '@/types';

/** Free links that open the maps app if it is installed, or its website if not. */
const MAP_LINKS: Record<NavigationApp, string> = {
  'google-maps': 'https://www.google.com/maps/dir/?api=1',
  'apple-maps': 'https://maps.apple.com/?dirflg=d',
};

export function openMaps(app: NavigationApp): void {
  void Linking.openURL(MAP_LINKS[app]);
}
