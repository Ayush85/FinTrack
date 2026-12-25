import React from 'react';
import {StyleProp, StyleSheet, View, ViewStyle} from 'react-native';
import {useThemedStyles} from '../../state/settings';
import {Palette, RADIUS, SPACE} from '../../theme';
import {Txt} from './Txt';

interface CardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  /** For cards that end in list rows, which carry their own space. */
  list?: boolean;
}

/** A pane of glass. Every section on every screen is one of these. */
export const Card: React.FC<CardProps> = ({children, style, list}) => {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={[styles.card, list && styles.list, style]}>{children}</View>
  );
};

export const CardHeader: React.FC<{title: string; right?: React.ReactNode}> = ({
  title,
  right,
}) => {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.header}>
      <Txt
        size={16}
        weight={700}
        numberOfLines={1}
        style={styles.title}
        accessibilityRole="header">
        {title}
      </Txt>
      {right}
    </View>
  );
};

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    card: {
      borderRadius: RADIUS.card,
      borderWidth: 1,
      borderColor: c.edge,
      padding: SPACE.card - 1,
      backgroundImage: c.shine,
      boxShadow: c.glow,
    },
    list: {paddingBottom: 7},
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      minHeight: 24,
      gap: 8,
    },
    title: {flexShrink: 1},
  });
