import React from 'react';
import {Pressable, StyleSheet, Text, TextInput, View} from 'react-native';
import {DateRange} from '../types';
import {formatDate} from '../utils';
import {useThemedStyles, useTheme} from '../state/settings';
import {Palette} from '../theme';
import {pickDate} from './ui/pickDate';

interface SearchBarProps {
  search: string;
  onSearch: (text: string) => void;
  range: DateRange;
  onRange: (range: DateRange) => void;
}

/** Search box and a from/to date range. */
export const SearchBar: React.FC<SearchBarProps> = ({
  search,
  onSearch,
  range,
  onRange,
}) => {
  const styles = useThemedStyles(makeStyles);
  const colors = useTheme();
  const today = new Date();
  const hasRange = Boolean(range.from || range.to);

  const pickFrom = () =>
    pickDate(
      range.from ?? range.to ?? today,
      from => {
        const to = range.to && range.to < from ? from : range.to;
        onRange({from, to});
      },
      today,
    );
  const pickTo = () =>
    pickDate(
      range.to ?? today,
      to => {
        const from = range.from && range.from > to ? to : range.from;
        onRange({from, to});
      },
      today,
    );

  return (
    <View style={styles.container}>
      <View style={styles.searchRow}>
        <TextInput
          style={styles.input}
          value={search}
          onChangeText={onSearch}
          placeholder="Search amount, sender, note…"
          placeholderTextColor={colors.textLight}
          returnKeyType="search"
          accessibilityLabel="Search transactions"
        />
        {search ? (
          <Pressable
            onPress={() => onSearch('')}
            hitSlop={10}
            accessibilityLabel="Clear search">
            <Text style={styles.clear}>✕</Text>
          </Pressable>
        ) : null}
      </View>
      <View style={styles.rangeRow}>
        <Pressable
          style={styles.dateButton}
          onPress={pickFrom}
          accessibilityRole="button">
          <Text style={styles.dateText}>
            From {range.from ? formatDate(range.from) : 'start'}
          </Text>
        </Pressable>
        <Pressable
          style={styles.dateButton}
          onPress={pickTo}
          accessibilityRole="button">
          <Text style={styles.dateText}>
            To {range.to ? formatDate(range.to) : 'today'}
          </Text>
        </Pressable>
        {hasRange ? (
          <Pressable
            onPress={() => onRange({from: null, to: null})}
            hitSlop={10}
            accessibilityLabel="Clear dates">
            <Text style={styles.clear}>✕</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
};

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    container: {marginHorizontal: 16, marginTop: 6},
    searchRow: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: c.card,
      borderRadius: 22,
      paddingHorizontal: 14,
    },
    input: {flex: 1, color: c.text, paddingVertical: 10, fontSize: 15},
    clear: {color: c.textMuted, fontSize: 16, paddingHorizontal: 6},
    rangeRow: {flexDirection: 'row', alignItems: 'center', marginTop: 8},
    dateButton: {
      backgroundColor: c.tab,
      borderRadius: 16,
      paddingVertical: 6,
      paddingHorizontal: 12,
      marginRight: 8,
    },
    dateText: {color: c.textSecondary, fontSize: 13, fontWeight: '600'},
  });
