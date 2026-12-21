import React from 'react';
import {ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {
  GradientBackground,
  Header,
  StatisticsSection,
  TransactionCard,
  FilterTabs,
} from '../components';
import {useTransactions, useFilters} from '../hooks';
import {TransactionService} from '../services/transactionService';
import {globalStyles} from '../styles';
import {COLORS} from '../constants';
import {Transaction} from '../types';

const keyExtractor = (item: Transaction) => item.id;
const renderItem = ({item}: {item: Transaction}) => <TransactionCard transaction={item} />;

const FinTrack: React.FC = () => {
  const {allTransactions, analysis, refreshing, loading, error, fetchTransactions} =
    useTransactions();
  const {dateFilter, typeFilter, filteredTransactions, setDateFilter, setTypeFilter} =
    useFilters({transactions: allTransactions});

  const emptyState = error ? (
    <View style={styles.message}>
      <Text style={styles.messageText}>{error.message}</Text>
      <Pressable
        accessibilityRole="button"
        style={styles.button}
        onPress={error.permissionBlocked ? TransactionService.openSettings : fetchTransactions}>
        <Text style={styles.buttonText}>
          {error.permissionBlocked ? 'Open Settings' : 'Try again'}
        </Text>
      </Pressable>
    </View>
  ) : (
    <View style={styles.message}>
      <Text style={styles.messageText}>No transactions found for this filter.</Text>
    </View>
  );

  return (
    <GradientBackground>
      {/* Edge-to-edge is always on from Android 15; keep content clear of the system bars. */}
      <SafeAreaView style={globalStyles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
        {loading ? (
          <ActivityIndicator style={styles.loader} size="large" color={COLORS.TEXT.WHITE} />
        ) : (
          <FlatList
            data={filteredTransactions}
            keyExtractor={keyExtractor}
            renderItem={renderItem}
            refreshing={refreshing}
            onRefresh={fetchTransactions}
            initialNumToRender={15}
            windowSize={11}
            ListHeaderComponent={
              <>
                <Header />
                <StatisticsSection
                  analysis={analysis}
                  onFilterChange={setDateFilter}
                  activeFilter={dateFilter}
                />
                <Text style={globalStyles.transactionTitle}>Transactions</Text>
                <FilterTabs activeFilter={typeFilter} onFilterChange={setTypeFilter} />
              </>
            }
            ListEmptyComponent={emptyState}
            contentContainerStyle={styles.contentContainer}
          />
        )}
      </SafeAreaView>
    </GradientBackground>
  );
};

const styles = StyleSheet.create({
  contentContainer: {
    paddingBottom: 24,
  },
  loader: {
    flex: 1,
  },
  message: {
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingVertical: 24,
  },
  messageText: {
    color: COLORS.TEXT.SECONDARY,
    fontSize: 15,
    textAlign: 'center',
    marginBottom: 12,
  },
  button: {
    backgroundColor: COLORS.BACKGROUND.ACTIVE_TAB,
    borderRadius: 20,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  buttonText: {
    color: COLORS.TEXT.WHITE,
    fontWeight: '600',
  },
});

export default FinTrack;
