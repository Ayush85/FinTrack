import React from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useThemedStyles} from '../state/settings';
import {Palette} from '../theme';
import {Icon, IconName} from './ui/Icon';
import {Txt} from './ui/Txt';

export type Tab = 'Home' | 'Transactions' | 'Insights' | 'Settings';

const TABS: Array<{tab: Tab | 'Add'; icon: IconName}> = [
  {tab: 'Home', icon: 'home'},
  {tab: 'Transactions', icon: 'list'},
  {tab: 'Add', icon: 'plus'},
  {tab: 'Insights', icon: 'chart'},
  {tab: 'Settings', icon: 'settings'},
];

interface TabBarProps {
  active: Tab;
  onChange: (tab: Tab) => void;
  onAdd: () => void;
  /** Tabs that show a dot, such as Insights when a budget is near its limit. */
  alerts?: Tab[];
}

export const TabBar: React.FC<TabBarProps> = ({
  active,
  onChange,
  onAdd,
  alerts = [],
}) => {
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[styles.bar, {paddingBottom: Math.max(insets.bottom, 8)}]}
      accessibilityRole="tablist">
      {TABS.map(({tab, icon}) => {
        if (tab === 'Add') {
          return (
            <View key={tab} style={styles.addTab}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Add a transaction"
                onPress={onAdd}
                style={({pressed}) => [styles.add, pressed && styles.pressed]}>
                <Icon name={icon} size={24} color="onAccent" />
              </Pressable>
            </View>
          );
        }
        const selected = tab === active;
        return (
          <Pressable
            key={tab}
            accessibilityRole="tab"
            accessibilityState={{selected}}
            onPress={() => onChange(tab)}
            style={styles.tab}>
            {/* Android drops the round corners if this is flattened away first. */}
            <View
              collapsable={false}
              style={[styles.pill, selected && styles.selected]}>
              <Icon name={icon} size={22} color={selected ? 'ink' : 'soft'} />
              {alerts.includes(tab) ? (
                <View style={styles.dot} accessibilityLabel="Needs attention" />
              ) : null}
            </View>
            <Txt
              size={12}
              weight={selected ? 700 : 500}
              color={selected ? 'ink' : 'soft'}
              numberOfLines={1}
              adjustsFontSizeToFit
              maxFontSizeMultiplier={1.1}
              style={styles.label}>
              {tab}
            </Txt>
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
      alignItems: 'center',
      paddingHorizontal: 4,
      borderTopWidth: 1,
      borderTopColor: c.edge,
      backgroundImage: c.shine,
    },
    tab: {
      flex: 1,
      height: 64,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 4,
    },
    addTab: {width: 64, alignItems: 'center'},
    pill: {
      width: 48,
      height: 28,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
    },
    selected: {backgroundColor: c.accentSoft},
    label: {letterSpacing: -0.2},
    dot: {
      position: 'absolute',
      top: 2,
      right: 9,
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: c.warningBar,
    },
    add: {
      width: 48,
      height: 48,
      borderRadius: 16,
      backgroundColor: c.accent,
      alignItems: 'center',
      justifyContent: 'center',
    },
    pressed: {opacity: 0.7},
  });
