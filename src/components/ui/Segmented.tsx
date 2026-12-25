import React from 'react';
import {Pressable, StyleProp, StyleSheet, View, ViewStyle} from 'react-native';
import {useThemedStyles} from '../../state/settings';
import {Palette, RADIUS} from '../../theme';
import {Icon, IconName} from './Icon';
import {ColorName, Txt} from './Txt';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  icon?: {name: IconName; color: ColorName; selected: ColorName};
}

interface SegmentedProps<T extends string> {
  options: ReadonlyArray<SegmentedOption<T>>;
  /** Null when none of them applies. */
  value: T | null;
  onChange: (value: T) => void;
  style?: StyleProp<ViewStyle>;
}

/** Two to four choices side by side, one of them on. */
export const Segmented = <T extends string>({
  options,
  value,
  onChange,
  style,
}: SegmentedProps<T>) => {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={[styles.track, style]} accessibilityRole="tablist">
      {options.map(o => {
        const selected = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{selected}}
            onPress={() => onChange(o.value)}
            style={[styles.option, selected && styles.selected]}>
            {o.icon ? (
              <Icon
                name={o.icon.name}
                size={15}
                color={selected ? o.icon.selected : o.icon.color}
              />
            ) : null}
            <Txt
              maxFontSizeMultiplier={o.icon ? 1.1 : 1.3}
              weight={selected ? 700 : 600}
              color={selected ? 'onPill' : 'mid'}
              numberOfLines={1}>
              {o.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
};

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    track: {
      flexDirection: 'row',
      height: 48,
      padding: 4,
      borderRadius: RADIUS.control,
      backgroundColor: c.sunk,
    },
    option: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      borderRadius: RADIUS.control - 4,
    },
    selected: {backgroundColor: c.pill},
  });
