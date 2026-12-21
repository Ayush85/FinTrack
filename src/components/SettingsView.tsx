import React, {useEffect, useState} from 'react';
import {ScrollView, StyleSheet, Switch, Text, View} from 'react-native';
import {useSettings, useTheme, useThemedStyles} from '../state/settings';
import {Palette, ThemeMode} from '../theme';
import {authenticate, isAppLockAvailable} from '../services/appLock';
import {Chip} from './ui/Chip';
import {Button} from './ui/Button';

export type ExportPeriod = 'This month' | 'Last 3 months' | 'All';
const PERIODS: ExportPeriod[] = ['This month', 'Last 3 months', 'All'];

interface SettingsViewProps {
  hiddenCount: number;
  onUnhideAll: () => void;
  onExport: (kind: 'csv' | 'pdf', period: ExportPeriod) => Promise<void>;
}

const THEMES: Array<{mode: ThemeMode; label: string}> = [
  {mode: 'system', label: 'Phone setting'},
  {mode: 'light', label: 'Light'},
  {mode: 'dark', label: 'Dark'},
];

export const SettingsView: React.FC<SettingsViewProps> = ({
  hiddenCount,
  onUnhideAll,
  onExport,
}) => {
  const styles = useThemedStyles(makeStyles);
  const colors = useTheme();
  const {settings, update} = useSettings();
  const [lockAvailable, setLockAvailable] = useState<boolean | null>(null);
  const [period, setPeriod] = useState<ExportPeriod>('This month');
  const [exportError, setExportError] = useState(false);
  const runExport = (kind: 'csv' | 'pdf') => {
    setExportError(false);
    onExport(kind, period).catch(() => setExportError(true));
  };

  useEffect(() => {
    isAppLockAvailable().then(setLockAvailable);
  }, []);

  const toggleLock = async (on: boolean) => {
    // Check the unlock works before turning the lock on, and before turning it off.
    if (
      await authenticate(
        on ? 'Confirm to turn on app lock' : 'Confirm to turn off app lock',
      )
    ) {
      update({appLock: on});
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Settings</Text>
      <Text style={styles.label}>Theme</Text>
      <View style={styles.wrap}>
        {THEMES.map(t => (
          <Chip
            key={t.mode}
            label={t.label}
            selected={settings.theme === t.mode}
            onPress={() => update({theme: t.mode})}
          />
        ))}
      </View>

      <View style={styles.switchRow}>
        <View style={styles.flex}>
          <Text style={styles.label}>App lock</Text>
          <Text style={styles.help}>
            {lockAvailable === false
              ? 'Set a screen lock on your phone first (Settings, then Security).'
              : 'Ask for your fingerprint, face or phone PIN when FinTrack opens.'}
          </Text>
        </View>
        <Switch
          value={settings.appLock}
          disabled={!lockAvailable && !settings.appLock}
          onValueChange={toggleLock}
          trackColor={{true: colors.activeTab, false: colors.tab}}
          accessibilityLabel="App lock"
        />
      </View>

      <Text style={styles.label}>Export</Text>
      <View style={styles.wrap}>
        {PERIODS.map(p => (
          <Chip
            key={p}
            label={p}
            selected={p === period}
            onPress={() => setPeriod(p)}
          />
        ))}
      </View>
      <View style={styles.exportRow}>
        <View style={styles.flex}>
          <Button label="CSV" kind="plain" onPress={() => runExport('csv')} />
        </View>
        <View style={styles.gap} />
        <View style={styles.flex}>
          <Button label="PDF" kind="plain" onPress={() => runExport('pdf')} />
        </View>
      </View>
      {exportError ? (
        <Text style={styles.help}>Couldn't make the file. Try again.</Text>
      ) : null}

      {hiddenCount > 0 ? (
        <>
          <Text style={styles.label}>Hidden transactions</Text>
          <Text style={styles.help}>
            You marked {hiddenCount} SMS as not a transaction.
          </Text>
          <Button label="Show them again" kind="plain" onPress={onUnhideAll} />
        </>
      ) : null}
    </ScrollView>
  );
};

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    container: {padding: 24, paddingBottom: 48},
    title: {color: c.text, fontSize: 26, fontWeight: 'bold', marginBottom: 8},
    label: {
      color: c.text,
      fontWeight: '600',
      fontSize: 15,
      marginTop: 12,
      marginBottom: 4,
    },
    help: {color: c.textMuted, fontSize: 13},
    wrap: {flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4},
    switchRow: {flexDirection: 'row', alignItems: 'center', marginTop: 8},
    flex: {flex: 1, paddingRight: 12},
    exportRow: {flexDirection: 'row'},
    gap: {width: 0},
  });
