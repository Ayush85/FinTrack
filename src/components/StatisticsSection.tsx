import React from 'react';
import {View, TouchableOpacity, StyleSheet} from 'react-native';
import {StatisticsCard} from './StatisticsCard';
import {ExpenseAnalysis, DateFilter} from '../types';
import {DATE_FILTERS} from '../constants';
import {useThemedStyles} from '../state/settings';
import {Palette} from '../theme';
import {formatAmount} from '../utils';

interface StatisticsSectionProps {
  analysis: ExpenseAnalysis;
  onFilterChange: (filter: DateFilter) => void;
  activeFilter: DateFilter;
}

const PERIODS = DATE_FILTERS.filter(f => f !== 'All') as Array<
  'Today' | 'Week' | 'Month'
>;
const KEY: Record<'Today' | 'Week' | 'Month', keyof ExpenseAnalysis> = {
  Today: 'today',
  Week: 'week',
  Month: 'month',
};

export const StatisticsSection: React.FC<StatisticsSectionProps> = ({
  analysis,
  onFilterChange,
  activeFilter,
}) => {
  const styles = useThemedStyles(makeStyles);
  const textStyle = {
    Today: styles.valueTextDay,
    Week: styles.valueTextWeek,
    Month: styles.valueTextMonth,
  };
  return (
    <View style={styles.statisticsContainer}>
      {PERIODS.map(period => {
        const data = analysis[KEY[period]];
        const active = activeFilter === period;
        return (
          <TouchableOpacity
            key={period}
            accessibilityRole="button"
            accessibilityState={{selected: active}}
            // Tapping the active period again clears the filter.
            onPress={() => onFilterChange(active ? 'All' : period)}
            style={active && styles.activeStatisticsCard}>
            <StatisticsCard
              title={period}
              values={[
                {amount: formatAmount(data.spent), direction: 'out'},
                {amount: formatAmount(data.credited), direction: 'in'},
              ]}
              textStyle={textStyle[period]}
            />
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    statisticsContainer: {
      paddingVertical: 8,
      marginBottom: 10,
    },
    activeStatisticsCard: {
      borderRadius: 10,
      backgroundColor: c.activeFilter,
    },
    valueTextDay: {
      fontSize: 44,
      fontWeight: 'bold',
      color: c.text,
      flexShrink: 1,
    },
    valueTextWeek: {
      fontSize: 36,
      fontWeight: 'bold',
      color: c.text,
      flexShrink: 1,
    },
    valueTextMonth: {
      fontSize: 32,
      fontWeight: 'bold',
      color: c.text,
      flexShrink: 1,
    },
  });
