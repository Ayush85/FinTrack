import React, {useCallback, useMemo} from 'react';
import {FlatList, Pressable, StyleSheet, View} from 'react-native';
import {Transaction} from '../types';
import {
  formatMoney,
  formatTotal,
  isOutflow,
  signed,
  spokenForeign,
} from '../utils';
import {detailOf, titleOf} from '../services/describe';
import {DayGroup, dayLabel, groupByDay} from '../services/period';
import {SPACE} from '../theme';
import {Card, CardHeader} from './ui/Card';
import {SignedAmount} from './ui/Amount';
import {DirectionTile, Row} from './ui/Row';
import {Txt} from './ui/Txt';

interface TransactionListProps {
  /** Newest first. */
  data: Transaction[];
  refreshing: boolean;
  onRefresh: () => void;
  onPressItem: (txn: Transaction) => void;
  header: React.ReactElement;
  empty: React.ReactElement;
}

/** One transaction. The arrow, its colour and the sign each say if it is money out or in. */
export const TransactionRow: React.FC<{
  transaction: Transaction;
  detail: string;
  first: boolean;
  onPress: (txn: Transaction) => void;
}> = ({transaction: t, detail, first, onPress}) => {
  const out = isOutflow(t);
  const title = titleOf(t);
  return (
    <Row
      first={first}
      lead={<DirectionTile out={out} />}
      title={title}
      sub={detail}
      spoken={`${out ? 'Expense' : 'Income'}, ${title}, ${
        t.currency
          ? spokenForeign(t.amount, t.currency)
          : `Rs ${formatMoney(t.amount)}`
      }, ${detail}`}
      hint="Edit this transaction"
      onPress={() => onPress(t)}
      chevron
      right={<SignedAmount amount={t.amount} out={out} currency={t.currency} />}
    />
  );
};

/** Says that the list below is only a part, with a way back to all of it. */
export const OnlyLine: React.FC<{what: string; onShowAll: () => void}> = ({
  what,
  onShowAll,
}) => (
  <View style={styles.only}>
    <Txt size={16} weight={700} numberOfLines={1} style={styles.onlyText}>
      Only {what}
    </Txt>
    <Pressable
      accessibilityRole="button"
      hitSlop={{top: 8, bottom: 8, left: 16, right: 16}}
      onPress={onShowAll}
      style={styles.showAll}>
      <Txt size={14} weight={600}>
        Show all
      </Txt>
    </Pressable>
  </View>
);

const DayCard = React.memo<{
  group: DayGroup;
  onPressItem: (txn: Transaction) => void;
}>(({group, onPressItem}) => (
  <Card list>
    <CardHeader
      title={dayLabel(group.date)}
      right={
        // With one row in it, the total would only repeat that row.
        group.counted > 1 ? (
          <View style={styles.totals}>
            {group.received ? (
              <Txt size={14} weight={600} color="received">
                {signed(formatTotal(group.received), false)}
              </Txt>
            ) : null}
            {group.spent ? (
              <Txt size={14} color="mid">
                {signed(formatTotal(group.spent), true)}
              </Txt>
            ) : null}
          </View>
        ) : null
      }
    />
    {group.items.map((t, i) => (
      <TransactionRow
        key={t.id}
        transaction={t}
        detail={detailOf(t)}
        first={i === 0}
        onPress={onPressItem}
      />
    ))}
  </Card>
));

const keyExtractor = (group: DayGroup) => group.key;

/** Transactions grouped by day, one card for each day. */
export const TransactionList: React.FC<TransactionListProps> = ({
  data,
  refreshing,
  onRefresh,
  onPressItem,
  header,
  empty,
}) => {
  const groups = useMemo(() => groupByDay(data), [data]);
  const renderItem = useCallback(
    ({item}: {item: DayGroup}) => (
      <DayCard group={item} onPressItem={onPressItem} />
    ),
    [onPressItem],
  );
  return (
    <FlatList
      data={groups}
      keyExtractor={keyExtractor}
      renderItem={renderItem}
      refreshing={refreshing}
      onRefresh={onRefresh}
      initialNumToRender={6}
      windowSize={9}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      ListHeaderComponent={header}
      ListHeaderComponentStyle={styles.header}
      ListEmptyComponent={empty}
      contentContainerStyle={styles.content}
    />
  );
};

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: SPACE.side,
    paddingBottom: SPACE.side,
    gap: SPACE.gap,
  },
  header: {gap: SPACE.gap},
  totals: {flexDirection: 'row', gap: 8},
  only: {
    minHeight: 32,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  onlyText: {flexShrink: 1},
  showAll: {minHeight: 32, justifyContent: 'center'},
});
