import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {CategoryShare, MonthTotal, Recurring} from '../services/analytics';
import {formatAmount, formatDate} from '../utils';
import {useTheme, useThemedStyles} from '../state/settings';
import {Palette} from '../theme';

const SLICE_COLORS = [
  '#7c4dff',
  '#ff7043',
  '#26a69a',
  '#ffca28',
  '#42a5f5',
  '#ec407a',
  '#8d6e63',
];

interface InsightsChartsProps {
  trend: MonthTotal[];
  shares: CategoryShare[];
  recurring: Recurring[];
}

/** Charts drawn with plain views, so no chart library is needed. */
export const InsightsCharts: React.FC<InsightsChartsProps> = ({
  trend,
  shares,
  recurring,
}) => {
  const styles = useThemedStyles(makeStyles);
  const colors = useTheme();
  const max = Math.max(1, ...trend.map(m => Math.max(m.spent, m.received)));

  return (
    <>
      <Text style={styles.section}>Last 6 months</Text>
      <View style={styles.card}>
        <View style={styles.bars}>
          {trend.map(m => (
            <View
              key={`${m.year}-${m.month}`}
              style={styles.barGroup}
              accessibilityLabel={`${m.label}: spent ${formatAmount(
                m.spent,
              )}, received ${formatAmount(m.received)}`}>
              <View style={styles.barPair}>
                <View
                  style={[
                    styles.bar,
                    {
                      height: `${(m.spent / max) * 100}%`,
                      backgroundColor: colors.debit,
                    },
                  ]}
                />
                <View
                  style={[
                    styles.bar,
                    {
                      height: `${(m.received / max) * 100}%`,
                      backgroundColor: colors.credit,
                    },
                  ]}
                />
              </View>
              <Text style={styles.axis}>{m.label}</Text>
            </View>
          ))}
        </View>
        <View style={styles.legendRow}>
          <Text style={[styles.legend, {color: colors.debit}]}>■ Spent</Text>
          <Text style={[styles.legend, {color: colors.credit}]}>
            ■ Received
          </Text>
        </View>
      </View>

      <Text style={styles.section}>Spending this month</Text>
      <View style={styles.card}>
        {shares.length === 0 ? (
          <Text style={styles.muted}>No spending yet this month.</Text>
        ) : (
          <>
            <View style={styles.stack}>
              {shares.map((s, i) => (
                <View
                  key={s.category}
                  style={{
                    flex: s.share,
                    backgroundColor: SLICE_COLORS[i % SLICE_COLORS.length],
                  }}
                />
              ))}
            </View>
            {shares.map((s, i) => (
              <View key={s.category} style={styles.shareRow}>
                <Text
                  style={[
                    styles.swatch,
                    {color: SLICE_COLORS[i % SLICE_COLORS.length]},
                  ]}>
                  ●
                </Text>
                <Text style={styles.shareName}>{s.category}</Text>
                <Text style={styles.muted}>
                  {Math.round(s.share * 100)}% · {formatAmount(s.amount)}
                </Text>
              </View>
            ))}
          </>
        )}
      </View>

      <Text style={styles.section}>Recurring</Text>
      <View style={styles.card}>
        {recurring.length === 0 ? (
          <Text style={styles.muted}>No repeating payments found yet.</Text>
        ) : (
          recurring.map(r => (
            <View key={r.merchant} style={styles.shareRow}>
              <View style={styles.flex}>
                <Text style={styles.shareName}>{r.merchant}</Text>
                <Text style={styles.muted}>
                  {r.cadence} · next about {formatDate(r.next)}
                </Text>
              </View>
              <Text style={styles.amount}>{formatAmount(r.amount)}</Text>
            </View>
          ))
        )}
      </View>
    </>
  );
};

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    section: {
      color: c.text,
      fontSize: 17,
      fontWeight: '700',
      marginTop: 16,
      marginBottom: 6,
      marginLeft: 4,
    },
    card: {
      backgroundColor: c.card,
      borderRadius: 12,
      padding: 14,
      marginVertical: 5,
    },
    bars: {flexDirection: 'row', height: 140, alignItems: 'flex-end'},
    barGroup: {flex: 1, alignItems: 'center', height: '100%'},
    barPair: {flex: 1, flexDirection: 'row', alignItems: 'flex-end'},
    bar: {
      width: 10,
      marginHorizontal: 1,
      borderTopLeftRadius: 3,
      borderTopRightRadius: 3,
    },
    axis: {color: c.textMuted, fontSize: 12, marginTop: 4},
    legendRow: {flexDirection: 'row', justifyContent: 'center', marginTop: 8},
    legend: {fontSize: 12, marginHorizontal: 8},
    stack: {
      flexDirection: 'row',
      height: 14,
      borderRadius: 7,
      overflow: 'hidden',
      marginBottom: 10,
    },
    shareRow: {flexDirection: 'row', alignItems: 'center', paddingVertical: 4},
    swatch: {fontSize: 14, marginRight: 8},
    shareName: {color: c.text, fontSize: 14, flex: 1},
    flex: {flex: 1},
    muted: {color: c.textMuted, fontSize: 13},
    amount: {color: c.debit, fontSize: 14, fontWeight: '600'},
  });
