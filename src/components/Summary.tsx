import React from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {useTheme, useThemedStyles} from '../state/settings';
import {Palette} from '../theme';
import {TypeFilter} from '../types';
import {formatTotal} from '../utils';
import {
  DayBar,
  Period,
  Totals,
  UNITS,
  Unit,
  dayLabel,
} from '../services/period';
import {Card} from './ui/Card';
import {Icon} from './ui/Icon';
import {Segmented} from './ui/Segmented';
import {Txt} from './ui/Txt';

const BAR_AREA = 64;
const UNIT_OPTIONS = UNITS.map(u => ({value: u, label: u}));

interface SummaryProps {
  totals: Totals;
  bars: DayBar[];
  period: Period;
  type: TypeFilter;
  onType: (type: TypeFilter) => void;
  onDay: (day: Date) => void;
  onUnit: (unit: Unit) => void;
}

/** Money out and in for the chosen dates, over one bar for each day of the month. */
export const Summary: React.FC<SummaryProps> = ({
  totals,
  bars,
  period,
  type,
  onType,
  onDay,
  onUnit,
}) => {
  const styles = useThemedStyles(makeStyles);
  const colors = useTheme();
  const top = Math.max(1, ...bars.map(b => b.spent));

  const total = (which: 'Debit' | 'Credit') => {
    const out = which === 'Debit';
    const color = out ? 'ink' : 'received';
    const label = out ? 'Spent' : 'Received';
    const value = formatTotal(out ? totals.spent : totals.received);
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityState={{selected: type === which}}
        accessibilityLabel={`${label} Rs ${value}`}
        accessibilityHint={`Shows only money ${label.toLowerCase()}`}
        onPress={() => onType(type === which ? 'All' : which)}
        style={[
          styles.total,
          type !== 'All' && type !== which && styles.dimmed,
        ]}>
        <View style={styles.totalLabel}>
          <Txt size={14} weight={600} color={color}>
            {label}
          </Txt>
          <Icon name={out ? 'out' : 'in'} size={14} color={color} />
        </View>
        <Txt
          size={28}
          weight={800}
          color={color}
          numberOfLines={1}
          adjustsFontSizeToFit
          maxFontSizeMultiplier={1.15}
          style={styles.totalValue}>
          {value}
        </Txt>
      </Pressable>
    );
  };

  return (
    <Card>
      <View style={styles.totals}>
        {total('Debit')}
        {total('Credit')}
      </View>
      <View style={styles.bars}>
        {bars.map(b => {
          const on = b.date >= period.from && b.date <= period.to;
          const height = b.spent ? Math.round(6 + (b.spent / top) * 50) : 4;
          return (
            <Pressable
              key={b.date.getDate()}
              accessibilityRole="button"
              accessibilityLabel={`${dayLabel(b.date)}, spent ${formatTotal(
                b.spent,
              )}`}
              disabled={b.future}
              onPress={() => onDay(b.date)}
              style={styles.day}>
              <View
                style={[
                  styles.bar,
                  {
                    height,
                    backgroundColor: b.future
                      ? colors.barFuture
                      : on
                      ? colors.ink
                      : colors.barOff,
                  },
                ]}
              />
              <View
                collapsable={false}
                style={[styles.dot, b.received > 0 && styles.dotOn]}
              />
            </Pressable>
          );
        })}
      </View>
      <View style={styles.ticks} importantForAccessibility="no-hide-descendants">
        {bars.map((b, i) => (
          <View key={b.date.getDate()} style={styles.tick}>
            {i % 7 === 0 ? (
              <Txt
                size={12}
                color="soft"
                maxFontSizeMultiplier={1}
                style={styles.tickText}>
                {i + 1}
              </Txt>
            ) : null}
          </View>
        ))}
      </View>
      <Segmented
        options={UNIT_OPTIONS}
        value={period.unit}
        onChange={onUnit}
        style={styles.units}
      />
    </Card>
  );
};

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    totals: {flexDirection: 'row', gap: 12},
    total: {flex: 1, gap: 2},
    dimmed: {opacity: 0.45},
    totalLabel: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      minHeight: 20,
    },
    totalValue: {letterSpacing: -0.9},
    bars: {flexDirection: 'row', height: BAR_AREA, marginTop: 12},
    day: {
      flex: 1,
      height: BAR_AREA,
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: 4,
    },
    bar: {width: 6, borderRadius: 3},
    dot: {width: 4, height: 4, borderRadius: 2},
    dotOn: {backgroundColor: c.received},
    ticks: {flexDirection: 'row', height: 16, marginTop: 4},
    tick: {flex: 1, alignItems: 'center'},
    // Wider than its day, so two digits stay on one line.
    tickText: {width: 24, textAlign: 'center'},
    units: {marginTop: 12},
  });
