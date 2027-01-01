export const colors = {
  background: '#14171A',
  surface: '#22282C',
  border: '#7C878D',
  text: '#F4F5F2',
  textMuted: '#B4BCC0',
  focus: '#FFFFFF',
  warning: '#F2B632',
} as const;

/** Overpass is an open-source typeface based on highway sign lettering. */
export const fonts = {
  regular: 'Overpass_400Regular',
  bold: 'Overpass_700Bold',
  black: 'Overpass_900Black',
} as const;

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 40, xxl: 64 } as const;
export const radius = { sm: 8, md: 14 } as const;

/** Smallest height for anything the driver taps. */
export const TOUCH_TARGET = 64;
/** At this width the layout splits into two columns. */
export const WIDE_LAYOUT_MIN_WIDTH = 900;
