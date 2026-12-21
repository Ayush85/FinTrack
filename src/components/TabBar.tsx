import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {useThemedStyles} from '../state/settings';
import {Palette} from '../theme';

export type Tab = 'Home' | 'Transactions' | 'Settings';

const TABS: Array<{tab: Tab; icon: string}> = [
  {tab: 'Home', icon: '\u2302\uFE0E'},
  {tab: 'Transactions', icon: '\u2630\uFE0E'},
  {tab: 'Settings', icon: '\u2699\uFE0E'},
];

interface TabBarProps {
  active: Tab;
  onChange: (tab: Tab) => void;
}

export const TabBar: React.FC<TabBarProps> = ({active, onChange}) => {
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
    selected: {color: c.activeTab, fontWeight: '700'},
  });
