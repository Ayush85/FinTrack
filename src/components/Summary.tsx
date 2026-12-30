import React from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {useTheme, useThemedStyles} from '../state/settings';
import {Palette, RADIUS} from '../theme';
import {TypeFilter} from '../types';
import {
  CurrencyTotal,
  formatForeign,
  formatTotal,
  signed,
  spokenForeign,
} from '../utils';
import {
  DayBar,
  Period,
  Totals,
  UNITS,
  Unit,
  dayLabel,
} from '../services/period';
import {Card} from './ui/Card';
import {DirectionTile} from './ui/Row';
import {Segmented} from './ui/Segmented';
import {Txt} from './ui/Txt';

const BAR_AREA = 70;
const UNIT_OPTIONS = UNITS.map(u => ({value: u, label: u}));

/** Marks a day with money in. */
const Plus = () => (
  <Txt
    size={14}
    weight={800}
    color="received"
    maxFontSizeMultiplier={1}
    style={plus.text}>
    +
  </Txt>
);
const plus = StyleSheet.create({
  text: {width: 14, height: 14, lineHeight: 14, textAlign: 'center'},
});

interface SummaryProps {
  totals: Totals;
  /** Money in other currencies, which the totals leave out. */
  foreign: CurrencyTotal[];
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
  foreign,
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
    const label = out ? 'Expense' : 'Income';
    const value = formatTotal(out ? totals.spent : totals.received);
    const selected = type === which;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityState={{selected}}
        accessibilityLabel={`${label} Rs ${value}`}
        accessibilityHint={
          selected
            ? 'Shows everything again'
            : `Shows only ${label.toLowerCase()}`
        }
        onPress={() => onType(selected ? 'All' : which)}
        style={({pressed}) => [
          styles.total,
          selected && styles.selected,
          pressed && styles.pressed,
        ]}>
        <View style={styles.totalLabel}>
          <DirectionTile small out={out} />
          <Txt weight={600} maxFontSizeMultiplier={1.15}>
            {label}
          </Txt>
        </View>
        <Txt
          size={26}
          weight={800}
          color={out ? 'ink' : 'received'}
          numberOfLines={1}
          adjustsFontSizeToFit
          maxFontSizeMultiplier={1.15}
          style={styles.totalValue}>
          {value}
        </Txt>
      </Pressable>
    );
  };

  const also = foreign.flatMap(f =>
    [
      {amount: f.spent, out: true},
      {amount: f.received, out: false},
    ]
      .filter(x => x.amount > 0)
      .map(({amount, out}) => ({
        text: signed(formatForeign(amount, f.currency), out),
        spoken: `${out ? 'expense' : 'income'} ${spokenForeign(
          amount,
          f.currency,
        )}`,
      })),
  );

  return (
    <Card>
      <View style={styles.totals}>
        {total('Debit')}
        {total('Credit')}
      </View>
      {also.length ? (
        <Txt
          size={13}
          weight={600}
          color="mid"
          numberOfLines={2}
          accessibilityLabel={`Not in these totals: ${also
            .map(a => a.spoken)
            .join(', ')}`}
          style={styles.also}>
          Also {also.map(a => a.text).join(', ')}
        </Txt>
      ) : null}
      <View style={styles.bars}>
        {bars.map(b => {
          const on = b.date >= period.from && b.date <= period.to;
          const height = b.spent ? Math.round(6 + (b.spent / top) * 50) : 4;
          return (
            <Pressable
              key={b.date.getDate()}
              accessibilityRole="button"
              accessibilityLabel={`${dayLabel(b.date)}, expense ${formatTotal(
                b.spent,
              )}${b.received ? `, income ${formatTotal(b.received)}` : ''}`}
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
                      ? colors.expenseBar
                      : colors.barOff,
                  },
                ]}
              />
              <View style={styles.plus}>
                {b.received > 0 ? <Plus /> : null}
              </View>
            </Pressable>
          );
        })}
      </View>
      <View
        style={styles.ticks}
        importantForAccessibility="no-hide-descendants">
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
      <View style={styles.key} importantForAccessibility="no-hide-descendants">
        <View style={styles.keyBar} />
        <Txt size={12} color="mid" maxFontSizeMultiplier={1.15}>
          Expense
        </Txt>
        <View style={styles.keyPlus}>
          <Plus />
        </View>
        <Txt size={12} color="mid" maxFontSizeMultiplier={1.15}>
          Income
        </Txt>
        <Txt
          size={12}
          color="soft"
          maxFontSizeMultiplier={1.15}
          style={styles.tip}>
          Tap a day
        </Txt>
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
    totals: {flexDirection: 'row', gap: 8},
    total: {
      flex: 1,
      gap: 6,
      paddingVertical: 10,
      paddingLeft: 11,
      paddingRight: 8,
      borderRadius: RADIUS.control,
      borderWidth: 1.5,
      borderColor: 'transparent',
      backgroundColor: c.sunk,
    },
    selected: {borderColor: c.ink},
    pressed: {opacity: 0.7},
    totalLabel: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    totalValue: {letterSpacing: -0.9},
    also: {marginTop: 10, marginHorizontal: 2},
    bars: {flexDirection: 'row', height: BAR_AREA, marginTop: 12},
    day: {
      flex: 1,
      height: BAR_AREA,
      alignItems: 'center',
      justifyContent: 'flex-end',
    },
    bar: {width: 6, borderRadius: 3},
    plus: {height: 14},
    ticks: {flexDirection: 'row', height: 16},
    tick: {flex: 1, alignItems: 'center'},
    // Wider than its day, so two digits stay on one line.
    tickText: {width: 24, textAlign: 'center'},
    key: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: 8,
      minHeight: 18,
    },
    keyBar: {
      width: 5,
      height: 12,
      borderRadius: 2.5,
      marginRight: 5,
      backgroundColor: c.expenseBar,
    },
    keyPlus: {marginLeft: 12, marginRight: 3},
    tip: {flex: 1, textAlign: 'right'},
    units: {marginTop: 12},
  });
