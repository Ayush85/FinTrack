import React from 'react';
import {View, Text, StyleSheet, TextStyle} from 'react-native';
import {StatisticsCardValue} from '../types';
import {useThemedStyles} from '../state/settings';
import {Palette} from '../theme';

interface StatisticsCardProps {
  title: string;
  values: StatisticsCardValue[];
  textStyle: TextStyle;
}

export const StatisticsCard: React.FC<StatisticsCardProps> = ({
  title,
  values,
  textStyle,
}) => {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.cardContainer}>
      <Text style={styles.cardTitle}>{title}</Text>
      <View style={styles.cardValues}>
        {values.map(item => (
          <View style={styles.valueRow} key={item.direction}>
            <Text style={textStyle} adjustsFontSizeToFit numberOfLines={1}>
              NPR {item.amount}
            </Text>
            <Text
              style={[
                styles.arrow,
                item.direction === 'out' ? styles.out : styles.in,
              ]}
              accessibilityLabel={
                item.direction === 'out' ? 'spent' : 'received'
              }>
              {item.direction === 'out' ? '▲' : '▼'}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
};

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    cardContainer: {
      marginBottom: 32,
      marginHorizontal: 24,
    },
    cardTitle: {
      color: c.text,
      fontSize: 24,
      fontWeight: 'bold',
      marginBottom: 4,
    },
    cardValues: {
      alignItems: 'flex-start',
    },
    valueRow: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      marginBottom: 4,
    },
    out: {color: c.debit},
    in: {color: c.credit},
    arrow: {
      fontSize: 20,
      marginLeft: 6,
      marginBottom: 6,
    },
  });
