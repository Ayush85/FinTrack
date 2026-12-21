import React, {useCallback} from 'react';
import {FlatList, StyleSheet} from 'react-native';
import {Transaction} from '../types';
import {TransactionCard} from './TransactionCard';

interface TransactionListProps {
  data: Transaction[];
  refreshing: boolean;
  onRefresh: () => void;
  onPressItem: (txn: Transaction) => void;
  header: React.ReactElement;
  empty: React.ReactElement;
}

const keyExtractor = (item: Transaction) => item.id;

export const TransactionList: React.FC<TransactionListProps> = ({
  data,
  refreshing,
  onRefresh,
  onPressItem,
  header,
  empty,
}) => {
  const renderItem = useCallback(
    ({item}: {item: Transaction}) => (
      <TransactionCard transaction={item} onPress={onPressItem} />
    ),
    [onPressItem],
  );
  return (
    <FlatList
      data={data}
      keyExtractor={keyExtractor}
      renderItem={renderItem}
      refreshing={refreshing}
      onRefresh={onRefresh}
      initialNumToRender={15}
      windowSize={11}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={header}
      ListEmptyComponent={empty}
      contentContainerStyle={styles.content}
    />
  );
};

const styles = StyleSheet.create({content: {paddingBottom: 96}});
