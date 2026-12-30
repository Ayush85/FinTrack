import React, {useMemo, useState} from 'react';
import {Transaction, TypeFilter} from '../types';
import {
  addDays,
  dayBars,
  inPeriod,
  ofType,
  periodAt,
  periodFromRange,
  periodLabel,
  stepPeriod,
  totalsOf,
} from '../services/period';
import {DateSheet} from './DateSheet';
import {Empty} from './Notice';
import {Summary} from './Summary';
import {foreignTotals} from '../utils';
import {OnlyLine, TransactionList} from './TransactionList';
import {IconButton} from './ui/Button';
import {TopBar} from './ui/TopBar';

interface HomeViewProps {
  transactions: Transaction[];
  oldest: Date;
  refreshing: boolean;
  onRefresh: () => void;
  onPressItem: (txn: Transaction) => void;
  notice: React.ReactNode;
}

/** Money out and in for a day, week, month or any dates, and the transactions behind it. */
export const HomeView: React.FC<HomeViewProps> = ({
  transactions,
  oldest,
  refreshing,
  onRefresh,
  onPressItem,
  notice,
}) => {
  const [period, setPeriod] = useState(() => periodAt('Month', new Date()));
  const [type, setType] = useState<TypeFilter>('All');
  const [picking, setPicking] = useState(false);

  const inDates = useMemo(
    () => inPeriod(transactions, period),
    [transactions, period],
  );
  const totals = useMemo(() => totalsOf(inDates), [inDates]);
  const foreign = useMemo(() => foreignTotals(inDates), [inDates]);
  const bars = useMemo(
    () => dayBars(transactions, period.to),
    [transactions, period],
  );
  const shown = useMemo(() => ofType(inDates, type), [inDates, type]);
  const previous = stepPeriod(period, -1, oldest);
  const next = stepPeriod(period, 1, oldest);

  const choose = (p: typeof period) => {
    setPeriod(p);
    setPicking(false);
  };
  const now = new Date();

  return (
    <>
      <TopBar
        title={periodLabel(period)}
        onPressTitle={() => setPicking(true)}
        titleHint="Opens a calendar"
        right={
          <>
            <IconButton
              icon="left"
              label="Earlier"
              disabled={!previous}
              onPress={() => previous && setPeriod(previous)}
            />
            <IconButton
              icon="right"
              label="Later"
              disabled={!next}
              onPress={() => next && setPeriod(next)}
            />
          </>
        }
      />
      <TransactionList
        data={shown}
        refreshing={refreshing}
        onRefresh={onRefresh}
        onPressItem={onPressItem}
        header={
          <>
            <Summary
              totals={totals}
              foreign={foreign}
              bars={bars}
              period={period}
              type={type}
              onType={setType}
              onDay={d => setPeriod(periodAt('Day', d))}
              onUnit={u => setPeriod(periodAt(u, period.to))}
            />
            {notice}
            {type === 'All' ? null : (
              <OnlyLine
                what={type === 'Debit' ? 'expenses' : 'income'}
                onShowAll={() => setType('All')}
              />
            )}
          </>
        }
        empty={
          transactions.length ? (
            <Empty
              title="Nothing here"
              text={`No ${
                type === 'All'
                  ? 'transactions'
                  : type === 'Debit'
                  ? 'expenses'
                  : 'income'
              } for these dates.`}
            />
          ) : (
            <Empty
              title="Nothing yet"
              text="Bank and wallet SMS show up here."
            />
          )
        }
      />
      <DateSheet
        visible={picking}
        from={period.from}
        to={period.to}
        oldest={oldest}
        onClose={() => setPicking(false)}
        shortcuts={[
          {label: 'Today', onPress: () => choose(periodAt('Day', now))},
          {label: 'This month', onPress: () => choose(periodAt('Month', now))},
          {
            label: 'Last month',
            onPress: () =>
              choose(
                periodAt(
                  'Month',
                  addDays(new Date(now.getFullYear(), now.getMonth(), 1), -1),
                ),
              ),
          },
        ]}
        onPick={(from, to) => choose(periodFromRange(from, to))}
      />
    </>
  );
};
