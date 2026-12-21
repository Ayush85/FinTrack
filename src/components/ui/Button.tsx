import React from 'react';
import {Pressable, StyleSheet, Text} from 'react-native';
import {useThemedStyles} from '../../state/settings';
import {Palette} from '../../theme';

interface ButtonProps {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'plain' | 'danger';
  disabled?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  label,
  onPress,
  kind = 'primary',
  disabled,
}) => {
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{disabled: !!disabled}}
      disabled={disabled}
      onPress={onPress}
      style={[styles.base, styles[kind], disabled && styles.disabled]}>
      <Text
        style={[
          styles.text,
          kind === 'plain' && styles.plainText,
          kind === 'danger' && styles.dangerText,
        ]}>
        {label}
      </Text>
    </Pressable>
  );
};

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    base: {
      borderRadius: 22,
      paddingHorizontal: 20,
      paddingVertical: 12,
      alignItems: 'center',
      marginVertical: 6,
    },
    primary: {backgroundColor: c.activeTab},
    plain: {backgroundColor: c.input},
    danger: {backgroundColor: c.input},
    disabled: {opacity: 0.5},
    text: {color: c.onAccent, fontWeight: '600', fontSize: 15},
    plainText: {color: c.text},
    dangerText: {color: c.debit},
  });
