import React from 'react';
import {Pressable, StyleSheet, Text} from 'react-native';
import {useThemedStyles} from '../../state/settings';
import {Palette} from '../../theme';

interface ChipProps {
  label: string;
  selected?: boolean;
  onPress: () => void;
}

export const Chip: React.FC<ChipProps> = ({label, selected, onPress}) => {
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{selected: !!selected}}
      onPress={onPress}
      style={[styles.chip, selected && styles.selected]}>
      <Text style={[styles.text, selected && styles.selectedText]}>
        {label}
      </Text>
    </Pressable>
  );
};

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    chip: {
      paddingVertical: 8,
      paddingHorizontal: 14,
      margin: 4,
      borderRadius: 20,
      backgroundColor: c.tab,
    },
    selected: {backgroundColor: c.activeTab},
    text: {color: c.textSecondary, fontWeight: '600'},
    selectedText: {color: c.onAccent},
  });
