import React from 'react';
import {Pressable, StyleProp, StyleSheet, ViewStyle} from 'react-native';
import {useThemedStyles} from '../../state/settings';
import {Palette, RADIUS} from '../../theme';
import {Icon, IconName} from './Icon';
import {ColorName, Txt} from './Txt';

interface ButtonProps {
  label: string;
  onPress: () => void;
  /** `glass` is a second button beside others, `text` a quiet one under the main button. */
  kind?: 'primary' | 'glass' | 'text' | 'danger';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

const TEXT_COLOR: Record<NonNullable<ButtonProps['kind']>, ColorName> = {
  primary: 'onAccent',
  glass: 'ink',
  text: 'ink',
  danger: 'danger',
};

export const Button: React.FC<ButtonProps> = ({
  label,
  onPress,
  kind = 'primary',
  disabled,
  style,
}) => {
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{disabled: !!disabled}}
      disabled={disabled}
      onPress={onPress}
      style={({pressed}) => [
        styles.base,
        kind === 'primary' && styles.primary,
        kind === 'glass' && styles.glass,
        disabled && styles.disabled,
        pressed && styles.pressed,
        style,
      ]}>
      <Txt
        size={kind === 'primary' ? 16 : kind === 'glass' ? 14 : 15}
        weight={kind === 'primary' ? 700 : 600}
        color={TEXT_COLOR[kind]}
        numberOfLines={1}>
        {label}
      </Txt>
    </Pressable>
  );
};

interface IconButtonProps {
  icon: IconName;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** A plain icon in a 44 dp touch area, for the title row. */
export const IconButton: React.FC<IconButtonProps> = ({
  icon,
  label,
  onPress,
  disabled,
  style,
}) => {
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{disabled: !!disabled}}
      disabled={disabled}
      onPress={onPress}
      style={({pressed}) => [
        styles.icon,
        disabled && styles.disabled,
        pressed && styles.pressed,
        style,
      ]}>
      <Icon name={icon} size={20} />
    </Pressable>
  );
};

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    base: {
      minHeight: 44,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: RADIUS.control,
      paddingHorizontal: 8,
    },
    primary: {minHeight: 52, backgroundColor: c.accent},
    glass: {
      backgroundColor: c.control,
      borderWidth: 1,
      borderColor: c.edge,
    },
    icon: {width: 44, height: 44, alignItems: 'center', justifyContent: 'center'},
    disabled: {opacity: 0.35},
    pressed: {opacity: 0.7},
  });
