import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {useColorScheme} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {Palette, ThemeMode, resolvePalette} from '../theme';

const KEY = 'fintrack_settings_v1';

export interface Settings {
  theme: ThemeMode;
  appLock: boolean;
}

const DEFAULTS: Settings = {theme: 'system', appLock: false};

interface SettingsContextValue {
  settings: Settings;
  loaded: boolean;
  update: (patch: Partial<Settings>) => void;
}

const SettingsContext = createContext<SettingsContextValue>({
  settings: DEFAULTS,
  loaded: true,
  update: () => {},
});

export const SettingsProvider: React.FC<{children: React.ReactNode}> = ({
  children,
}) => {
  const [settings, setSettings] = useState<Settings>(DEFAULTS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then(raw => raw && setSettings({...DEFAULTS, ...JSON.parse(raw)}))
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  const update = useCallback((patch: Partial<Settings>) => {
    setSettings(prev => {
      const next = {...prev, ...patch};
      AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({settings, loaded, update}),
    [settings, loaded, update],
  );
  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => useContext(SettingsContext);

/** The active colour palette, following the user's choice or the system setting. */
export const useTheme = (): Palette => {
  const system = useColorScheme();
  const {settings} = useSettings();
  return resolvePalette(settings.theme, system);
};

/** Builds a StyleSheet from the active palette, rebuilt only when the palette changes. */
export const useThemedStyles = <T,>(factory: (c: Palette) => T): T => {
  const colors = useTheme();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => factory(colors), [colors]);
};
