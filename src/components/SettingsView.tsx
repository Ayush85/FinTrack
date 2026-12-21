import React, {useEffect, useState} from 'react';
import {ScrollView, StyleSheet, Switch, Text, View} from 'react-native';
import {useSettings, useTheme, useThemedStyles} from '../state/settings';
import {Palette, ThemeMode} from '../theme';
import {authenticate, isAppLockAvailable} from '../services/appLock';
import {Chip} from './ui/Chip';
import {Button} from './ui/Button';

interface SettingsViewProps {
  hiddenCount: number;
  onUnhideAll: () => void;
}

const THEMES: Array<{mode: ThemeMode; label: string}> = [
  {mode: 'system', label: 'Phone setting'},
  {mode: 'light', label: 'Light'},
  {mode: 'dark', label: 'Dark'},
];

export const SettingsView: React.FC<SettingsViewProps> = ({
  hiddenCount,
  onUnhideAll,
}) => {
  const styles = useThemedStyles(makeStyles);
  const colors = useTheme();
  const {settings, update} = useSettings();
  const [lockAvailable, setLockAvailable] = useState<boolean | null>(null);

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
  });
