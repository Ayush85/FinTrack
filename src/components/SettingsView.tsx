import React, {useEffect, useState} from 'react';
import {Pressable, ScrollView, StyleSheet, View} from 'react-native';
import {useSettings, useThemedStyles} from '../state/settings';
import {Palette, SPACE, ThemeMode} from '../theme';
import {authenticate, isAppLockAvailable} from '../services/appLock';
import {DebugSmsExport} from './DebugSmsExport';
import {LABELLING_BUILD} from '../buildFlags';
import {Button} from './ui/Button';
import {Card, CardHeader} from './ui/Card';
import {Icon} from './ui/Icon';
import {Row, Tile} from './ui/Row';
import {Segmented} from './ui/Segmented';
import {Sheet} from './ui/Sheet';
import {TopBar} from './ui/TopBar';
import {Txt} from './ui/Txt';

export type ExportPeriod = 'This month' | 'Last 3 months' | 'All';
const PERIODS: Array<{value: ExportPeriod; label: string}> = [
  {value: 'This month', label: 'This month'},
  {value: 'Last 3 months', label: '3 months'},
  {value: 'All', label: 'All'},
];

const THEMES: Array<{value: ThemeMode; label: string}> = [
  {value: 'system', label: 'Phone'},
  {value: 'light', label: 'Light'},
  {value: 'dark', label: 'Dark'},
];

interface SettingsViewProps {
  hiddenCount: number;
  onUnhideAll: () => void;
  onExport: (kind: 'csv' | 'pdf', period: ExportPeriod) => Promise<void>;
}

const Toggle: React.FC<{
  value: boolean;
  disabled?: boolean;
  onChange: (on: boolean) => void;
  label: string;
}> = ({value, disabled, onChange, label}) => {
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{checked: value, disabled: !!disabled}}
      disabled={disabled}
      hitSlop={8}
      onPress={() => onChange(!value)}
      style={[
        styles.toggle,
        value && styles.toggleOn,
        disabled && styles.disabled,
      ]}>
      <View style={[styles.knob, value && styles.knobOn]} />
    </Pressable>
  );
};

export const SettingsView: React.FC<SettingsViewProps> = ({
  hiddenCount,
  onUnhideAll,
  onExport,
}) => {
  const styles = useThemedStyles(makeStyles);
  const {settings, update} = useSettings();
  const [lockAvailable, setLockAvailable] = useState<boolean | null>(null);
  const [panel, setPanel] = useState<'export' | 'hidden' | null>(null);
  const [period, setPeriod] = useState<ExportPeriod>('This month');
  const [exportError, setExportError] = useState(false);
  const closePanel = () => setPanel(null);
  const runExport = (kind: 'csv' | 'pdf') => {
    setExportError(false);
    onExport(kind, period)
      .then(closePanel)
      .catch(() => setExportError(true));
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
    <>
      <TopBar title="Settings" />
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}>
        <Card style={styles.single}>
          <Row
            first
            lead={<Tile icon="shield" color="received" />}
            title="Only on this phone"
            sub="FinTrack never goes online"
          />
        </Card>

        <Card style={styles.gap}>
          <CardHeader title="Theme" />
          <Segmented
            options={THEMES}
            value={settings.theme}
            onChange={theme => update({theme})}
          />
        </Card>

        <Card list>
          <CardHeader title="Privacy" />
          <Row
            first
            lead={<Tile icon="lock" />}
            title="App lock"
            sub={
              lockAvailable === false
                ? 'Set a phone lock first'
                : 'Fingerprint, face or phone PIN'
            }
            right={
              <Toggle
                label="App lock"
                value={settings.appLock}
                disabled={!lockAvailable && !settings.appLock}
                onChange={toggleLock}
              />
            }
          />
          {hiddenCount > 0 ? (
            <Row
              lead={<Tile icon="message" />}
              title="Hidden messages"
              sub="Marked as not a transaction"
              onPress={() => setPanel('hidden')}
              right={
                <View style={styles.count}>
                  <Txt weight={600}>{hiddenCount}</Txt>
                  <Icon name="right" size={16} color="soft" />
                </View>
              }
            />
          ) : null}
        </Card>

        <Card list>
          <CardHeader title="Your data" />
          <Row
            first
            lead={<Tile icon="deposit" />}
            title="Export"
            sub="CSV or PDF"
            onPress={() => setPanel('export')}
            right={<Icon name="right" size={16} color="soft" />}
          />
        </Card>
        {(__DEV__ || LABELLING_BUILD) && <DebugSmsExport />}
      </ScrollView>

      <Sheet visible={panel === 'export'} title="Export" onClose={closePanel}>
        <Segmented options={PERIODS} value={period} onChange={setPeriod} />
        {exportError ? (
          <Txt size={14} color="danger" style={styles.center}>
            Couldn't make the file. Try again.
          </Txt>
        ) : null}
        <View style={styles.buttons}>
          <Button
            label="CSV"
            onPress={() => runExport('csv')}
            style={styles.flex}
          />
          <Button
            label="PDF"
            onPress={() => runExport('pdf')}
            style={styles.flex}
          />
        </View>
      </Sheet>
      <Sheet
        visible={panel === 'hidden'}
        title="Hidden messages"
        onClose={closePanel}>
        <Txt size={15} weight={400} color="mid" style={styles.center}>
          You marked {hiddenCount} SMS as not a transaction.
        </Txt>
        <Button
          label="Show them again"
          onPress={() => {
            closePanel();
            onUnhideAll();
          }}
        />
      </Sheet>
    </>
  );
};

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    container: {
      paddingHorizontal: SPACE.side,
      paddingBottom: SPACE.side,
      gap: SPACE.gap,
    },
    single: {paddingVertical: 9},
    gap: {gap: 12},
    count: {flexDirection: 'row', alignItems: 'center', gap: 6},
    toggle: {
      width: 52,
      height: 32,
      borderRadius: 16,
      padding: 4,
      backgroundColor: c.barOff,
    },
    toggleOn: {backgroundColor: c.accent, alignItems: 'flex-end'},
    knob: {width: 24, height: 24, borderRadius: 12, backgroundColor: '#FFFFFF'},
    knobOn: {backgroundColor: c.onAccent},
    disabled: {opacity: 0.4},
    buttons: {flexDirection: 'row', gap: 8},
    flex: {flex: 1},
    center: {textAlign: 'center'},
  });
