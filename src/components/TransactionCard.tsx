import React from 'react';
import {View, Text, StyleSheet, Pressable} from 'react-native';
import {Transaction} from '../types';
import {formatDate, formatCurrency, isOutflow} from '../utils';
import {useThemedStyles} from '../state/settings';
import {Palette} from '../theme';

interface TransactionCardProps {
  transaction: Transaction;
  onPress?: (transaction: Transaction) => void;
}

export const TransactionCard = React.memo<TransactionCardProps>(
  ({transaction, onPress}) => {
    const styles = useThemedStyles(makeStyles);
    const tag =
      transaction.source === 'manual'
        ? 'Manual'
        : transaction.edited
        ? 'Edited'
        : null;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityHint="Edit this transaction"
        onPress={onPress ? () => onPress(transaction) : undefined}
        style={styles.transactionCard}>
        <View style={styles.rowBetween}>
          <Text
            style={[
              styles.amount,
              isOutflow(transaction) ? styles.debit : styles.credit,
            ]}>
            {formatCurrency(transaction.amount)}
          </Text>
          <Text style={styles.type}>{transaction.type}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.category}>{transaction.category}</Text>
          {tag ? <Text style={styles.tag}>{tag}</Text> : null}
        </View>
        {transaction.note ? (
          <Text style={styles.note} numberOfLines={2}>
            {transaction.note}
          </Text>
        ) : null}
        <View style={styles.rowBetween}>
          <Text style={styles.address} numberOfLines={1}>
            {[transaction.merchant, transaction.account]
              .filter(Boolean)
              .join(' · ') || transaction.address}
          </Text>
          <Text style={styles.date}>{formatDate(transaction.date)}</Text>
        </View>
      </Pressable>
    );
  },
);

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    transactionCard: {
      backgroundColor: c.card,
      marginHorizontal: 16,
      marginVertical: 6,
      borderRadius: 12,
      padding: 16,
      shadowColor: '#000',
      shadowOpacity: 0.1,
      shadowRadius: 4,
      elevation: 3,
    },
    rowBetween: {flexDirection: 'row', justifyContent: 'space-between'},
    row: {flexDirection: 'row', alignItems: 'center'},
    amount: {fontSize: 18, fontWeight: 'bold'},
    debit: {color: c.debit},
    credit: {color: c.credit},
    type: {fontSize: 14, color: c.textMuted},
    category: {fontSize: 14, color: c.textSecondary, marginVertical: 4},
    tag: {
      fontSize: 11,
      color: c.textMuted,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: c.textLight,
      borderRadius: 8,
      paddingHorizontal: 6,
      marginLeft: 8,
    },
    note: {fontSize: 13, color: c.textSecondary, marginBottom: 4},
    address: {fontSize: 12, color: c.textLight, flexShrink: 1},
    date: {fontSize: 12, color: c.textLight, marginLeft: 8},
  });
