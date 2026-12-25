import React, {useCallback, useMemo} from 'react';
import {FlatList, StyleSheet, View} from 'react-native';
import {Transaction} from '../types';
import {formatMoney, formatTotal, isOutflow} from '../utils';
import {DayGroup, dayLabel, groupByDay} from '../services/period';
import {SPACE} from '../theme';
import {Card, CardHeader} from './ui/Card';
import {Row, Tile} from './ui/Row';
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

/** Where the money came from or went, under the name. */
const describe = (t: Transaction) =>
  [
    t.source === 'manual' ? `${t.account}, added by you` : t.account,
    t.note !== t.merchant && t.note,
  ]
    .filter(Boolean)
    .join(', ');

const DayCard = React.memo<{
  group: DayGroup;
  onPressItem: (txn: Transaction) => void;
}>(({group, onPressItem}) => (
  <Card list>
    <CardHeader
      title={dayLabel(group.date)}
      right={
        <View style={styles.totals}>
          {group.received ? (
            <Txt size={14} weight={600} color="received">
              +{formatTotal(group.received)}
            </Txt>
          ) : null}
          {group.spent ? (
            <Txt size={14} color="mid">
              {formatTotal(group.spent)}
            </Txt>
          ) : null}
        </View>
      }
    />
    {group.items.map((t, i) => {
      const out = isOutflow(t);
      // No merchant in the SMS: show what kind of transaction it is.
      const name = t.merchant || t.category;
      return (
        <Row
          key={t.id}
          first={i === 0}
          lead={<Tile name={name} />}
          title={name}
          sub={describe(t)}
          onPress={() => onPressItem(t)}
          hint="Edit this transaction"
          right={
            <Txt size={16} weight={700} color={out ? 'ink' : 'received'}>
              {out ? '' : '+'}
              {formatMoney(t.amount)}
            </Txt>
          }
        />
      );
    })}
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
});
