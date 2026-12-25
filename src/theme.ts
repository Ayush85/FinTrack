/** Light and dark colour palettes. Components read the active one with useTheme(). */
export interface Palette {
  isDark: boolean;
  /** Behind the soft background picture, and shown until it is drawn. */
  background: string;
  /** Translucent fill of a glass panel, brighter at the top left. */
  shine: string;
  /** Bright rim of a glass panel. */
  edge: string;
  glow: string;
  /** Fill of buttons and fields that sit on glass. */
  control: string;
  /** Tracks: segmented controls and progress bars. */
  sunk: string;
  line: string;
  tile: string;
  tileInk: string;
  ink: string;
  mid: string;
  soft: string;
  /** Days outside the period, or in the future. */
  faint: string;
  /** Main buttons and the selected item. */
  accent: string;
  onAccent: string;
  accentSoft: string;
  /** Behind the icon of the open tab. */
  tabOn: string;
  /** The raised part of a segmented control. */
  pill: string;
  onPill: string;
  onPillExpense: string;
  onPillReceived: string;
  scrim: string;
  /** Money out. Amounts stay in ink; this is for icons, signs and bars. */
  expense: string;
  expenseBar: string;
  expenseTile: string;
  /** Money in. */
  received: string;
  receivedTile: string;
  receivedBar: string;
  barOff: string;
  barFuture: string;
  warning: string;
  warningBar: string;
  danger: string;
  dangerBar: string;
  notice: string;
  onNotice: string;
}

export const LIGHT: Palette = {
  isDark: false,
  background: '#FBF3EC',
  shine:
    'linear-gradient(150deg, rgba(255,255,255,0.74), rgba(255,255,255,0.46))',
  edge: 'rgba(255,255,255,0.95)',
  glow: '0 10px 30px rgba(110,70,45,0.13)',
  control: 'rgba(255,255,255,0.58)',
  sunk: 'rgba(70,45,30,0.075)',
  line: 'rgba(80,55,40,0.13)',
  tile: 'rgba(255,255,255,0.72)',
  tileInk: '#3A2E29',
  ink: '#211A17',
  mid: '#4F443F',
  soft: '#5F544E',
  faint: 'rgba(33,26,23,0.42)',
  accent: '#241C19',
  onAccent: '#FFF8F2',
  accentSoft: 'rgba(70,45,30,0.11)',
  tabOn: 'rgba(33,27,25,0.12)',
  pill: '#FFFFFF',
  onPill: '#211A17',
  onPillExpense: '#9E3A1A',
  onPillReceived: '#06624F',
  scrim: 'rgba(48,32,24,0.42)',
  expense: '#9E3A1A',
  expenseBar: '#D9653E',
  expenseTile: 'rgba(219,106,68,0.18)',
  received: '#06624F',
  receivedTile: 'rgba(6,98,79,0.14)',
  receivedBar: '#0F8F78',
  barOff: 'rgba(33,26,23,0.22)',
  barFuture: 'rgba(33,26,23,0.12)',
  warning: '#7A4300',
  warningBar: '#D98A1C',
  danger: '#A3271F',
  dangerBar: '#C8433A',
  notice: 'rgba(255,232,190,0.85)',
  onNotice: '#6E3E00',
};

export const DARK: Palette = {
  isDark: true,
  background: '#12100F',
  shine:
    'linear-gradient(150deg, rgba(255,255,255,0.125), rgba(255,255,255,0.05))',
  edge: 'rgba(255,255,255,0.20)',
  glow: '0 12px 30px rgba(0,0,0,0.28)',
  control: 'rgba(255,255,255,0.085)',
  sunk: 'rgba(255,255,255,0.09)',
  line: 'rgba(255,255,255,0.11)',
  tile: 'rgba(255,255,255,0.12)',
  tileInk: '#F3EAE4',
  ink: '#F8F3EF',
  mid: '#DDD5CF',
  soft: '#CDC4BE',
  faint: 'rgba(255,255,255,0.38)',
  accent: '#F7EFE9',
  onAccent: '#211A17',
  accentSoft: 'rgba(255,255,255,0.15)',
  tabOn: 'rgba(255,240,234,0.24)',
  pill: '#F7EFE9',
  onPill: '#211A17',
  onPillExpense: '#9E3A1A',
  onPillReceived: '#06624F',
  scrim: 'rgba(0,0,0,0.60)',
  expense: '#FFB79D',
  expenseBar: '#FF9A78',
  expenseTile: 'rgba(255,138,101,0.24)',
  received: '#8BEBD3',
  receivedTile: 'rgba(110,235,205,0.20)',
  receivedBar: '#35B79C',
  barOff: 'rgba(255,255,255,0.28)',
  barFuture: 'rgba(255,255,255,0.14)',
  warning: '#FFCB7A',
  warningBar: '#E9A63C',
  danger: '#FFB5AD',
  dangerBar: '#EE7268',
  notice: 'rgba(255,196,110,0.18)',
  onNotice: '#FFD79A',
};

/** One grid for every screen, in dp. */
export const SPACE = {side: 20, card: 16, gap: 12} as const;
export const RADIUS = {card: 24, control: 14, tile: 12} as const;
/** Height of the title row under the status bar. */
export const TOP_BAR = 44;

/** Figtree, bundled in android/app/src/main/assets/fonts. */
export const FONTS = {
  400: 'Figtree-Regular',
  500: 'Figtree-Medium',
  600: 'Figtree-SemiBold',
  700: 'Figtree-Bold',
  800: 'Figtree-ExtraBold',
} as const;
export type Weight = keyof typeof FONTS;

export type ThemeMode = 'system' | 'light' | 'dark';

export const resolvePalette = (
  mode: ThemeMode,
  system: string | null | undefined,
): Palette =>
  mode === 'dark' || (mode === 'system' && system === 'dark') ? DARK : LIGHT;
