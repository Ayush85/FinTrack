import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {useThemedStyles} from '../state/settings';
import {Palette} from '../theme';

export type Tab = 'Home' | 'Transactions' | 'Insights' | 'Settings';

const TABS: Array<{tab: Tab; icon: string}> = [
  {tab: 'Home', icon: '\u2302\uFE0E'},
  {tab: 'Transactions', icon: '\u2630\uFE0E'},
  {tab: 'Insights', icon: '\u25D4\uFE0E'},
  {tab: 'Settings', icon: '\u2699\uFE0E'},
];

interface TabBarProps {
  active: Tab;
  onChange: (tab: Tab) => void;
  /** Tabs that show a dot, such as Insights when a budget is near its limit. */
  alerts?: Tab[];
}

export const TabBar: React.FC<TabBarProps> = ({
  active,
  onChange,
  alerts = [],
}) => {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.bar} accessibilityRole="tablist">
      {TABS.map(({tab, icon}) => {
        const selected = tab === active;
        return (
          <Pressable
            key={tab}
            accessibilityRole="tab"
            accessibilityState={{selected}}
            onPress={() => onChange(tab)}
            style={styles.tab}>
            <Text style={[styles.icon, selected && styles.selected]}>
              {icon}
            </Text>
            {alerts.includes(tab) ? (
              <View style={styles.dot} accessibilityLabel="Needs attention" />
            ) : null}
            <Text style={[styles.label, selected && styles.selected]}>
              {tab}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    bar: {
      flexDirection: 'row',
      backgroundColor: c.card,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: c.border,
    },
    tab: {flex: 1, alignItems: 'center', paddingVertical: 8},
    icon: {fontSize: 20, color: c.textLight},
    label: {fontSize: 12, color: c.textLight, marginTop: 2},
    dot: {
      position: 'absolute',
      top: 6,
      right: '32%',
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: c.warning,
    },
    selected: {color: c.activeTab, fontWeight: '700'},
  });
