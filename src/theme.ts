/** Light and dark colour palettes. Components read the active one with useTheme(). */
export interface Palette {
  isDark: boolean;
  gradientStart: string;
  gradientEnd: string;
  card: string;
  sheet: string;
  input: string;
  border: string;
  overlay: string;
  pill: string;
  activeFilter: string;
  tab: string;
  activeTab: string;
  debit: string;
  credit: string;
  warning: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  textLight: string;
  onAccent: string;
}

export const LIGHT: Palette = {
  isDark: false,
  gradientStart: '#8C8CFF',
  gradientEnd: '#D89DFF',
  card: 'rgba(255, 255, 255, 0.9)',
  sheet: '#ffffff',
  input: '#f4f3f8',
  border: '#dddde6',
  overlay: 'rgba(0, 0, 0, 0.4)',
  pill: 'rgba(255, 255, 255, 0.3)',
  activeFilter: 'rgba(140, 78, 226, 0.12)',
  tab: 'rgba(221, 221, 221, 0.8)',
  activeTab: 'rgba(98, 0, 238, 0.8)',
  debit: '#e53935',
  credit: '#43a047',
  warning: '#f59e0b',
  text: '#000000',
  textSecondary: '#333333',
  textMuted: '#666666',
  textLight: '#888888',
  onAccent: '#ffffff',
};

export const DARK: Palette = {
  isDark: true,
  gradientStart: '#1c1b2e',
  gradientEnd: '#2d1f42',
  card: 'rgba(42, 41, 58, 0.94)',
  sheet: '#24232f',
  input: '#302f3d',
  border: '#3e3d4c',
  overlay: 'rgba(0, 0, 0, 0.6)',
  pill: 'rgba(255, 255, 255, 0.12)',
  activeFilter: 'rgba(180, 140, 255, 0.18)',
  tab: 'rgba(80, 80, 100, 0.8)',
  activeTab: 'rgba(140, 90, 255, 0.9)',
  debit: '#ff6b66',
  credit: '#66d17a',
  warning: '#fbbf24',
  text: '#f2f2f7',
  textSecondary: '#d2d2da',
  textMuted: '#a3a3b0',
  textLight: '#8b8b98',
  onAccent: '#ffffff',
};

export type ThemeMode = 'system' | 'light' | 'dark';

export const resolvePalette = (
  mode: ThemeMode,
  system: string | null | undefined,
): Palette =>
  mode === 'dark' || (mode === 'system' && system === 'dark') ? DARK : LIGHT;
