import React, {useEffect, useState} from 'react';
import {Pressable, StyleSheet, Text, TextInput, View} from 'react-native';
import {Transaction} from '../types';
import {
  TRANSACTION_CATEGORIES,
  TRANSACTION_TYPES,
  TransactionCategory,
  TransactionType,
} from '../constants';
import {formatDate, parseAmountInput} from '../utils';
import {useTheme, useThemedStyles} from '../state/settings';
import {Palette} from '../theme';
import {Sheet} from './ui/Sheet';
import {Chip} from './ui/Chip';
import {Button} from './ui/Button';
import {pickDate} from './ui/pickDate';
import {CASH_ACCOUNT} from '../services/enrich';

export interface TransactionFormValues {
  type: TransactionType;
  amount: number;
  category: TransactionCategory;
  note: string;
  date: Date;
  merchant: string;
  account: string;
}

interface TransactionFormProps {
  visible: boolean;
  /** The transaction to edit. Null adds a new manual entry. */
  transaction: Transaction | null;
  onClose: () => void;
  onSave: (values: TransactionFormValues) => void;
  /** SMS only: mark as not a transaction. */
  onHide: () => void;
  /** SMS only: undo the user's changes. */
  onReset: () => void;
  /** Manual only. */
  onDelete: () => void;
  /** Accounts to choose from for a manual entry. */
  accounts: string[];
}

const CATEGORIES = Object.values(TRANSACTION_CATEGORIES);
const TYPES = Object.values(TRANSACTION_TYPES);

export const TransactionForm: React.FC<TransactionFormProps> = ({
  visible,
  transaction,
  onClose,
  onSave,
  onHide,
  onReset,
  onDelete,
  accounts,
}) => {
  const styles = useThemedStyles(makeStyles);
  const colors = useTheme();
  const isSms = transaction?.source === 'sms';
  const [type, setType] = useState<TransactionType>('Debit');
  const [amountText, setAmountText] = useState('');
  const [category, setCategory] = useState<TransactionCategory>('Payment');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(new Date());
  const [merchant, setMerchant] = useState('');
  const [account, setAccount] = useState(CASH_ACCOUNT);

  useEffect(() => {
    if (visible) {
      setType(transaction?.type ?? 'Debit');
      setAmountText(transaction ? String(transaction.amount) : '');
      setCategory(transaction?.category ?? 'Payment');
      setNote(transaction?.note ?? '');
      setDate(transaction?.date ?? new Date());
      setMerchant(transaction?.merchant ?? '');
      setAccount(transaction?.account ?? CASH_ACCOUNT);
    }
  }, [visible, transaction]);

  const amount = parseAmountInput(amountText);
  const title = !transaction ? 'Add a transaction' : 'Edit transaction';

  return (
    <Sheet visible={visible} title={title} onClose={onClose}>
      {isSms ? (
        <Text style={styles.original} numberOfLines={4}>
          {transaction?.address}: {transaction?.message}
        </Text>
      ) : null}

      <Text style={styles.label}>Type</Text>
      <View style={styles.wrap}>
        {TYPES.map(t => (
          <Chip
            key={t}
            label={t}
            selected={t === type}
            onPress={() => setType(t)}
          />
        ))}
      </View>

      <Text style={styles.label}>Amount (NPR)</Text>
      <TextInput
        style={styles.input}
        value={amountText}
        onChangeText={setAmountText}
        keyboardType="decimal-pad"
        placeholder="0.00"
        placeholderTextColor={colors.textLight}
        accessibilityLabel="Amount"
      />
      {amountText && amount === null ? (
        <Text style={styles.error}>
          Enter an amount above 0, like 1250 or 1250.50
        </Text>
      ) : null}

      <Text style={styles.label}>Category</Text>
      <View style={styles.wrap}>
        {CATEGORIES.map(cat => (
          <Chip
            key={cat}
            label={cat}
            selected={cat === category}
            onPress={() => setCategory(cat)}
          />
        ))}
      </View>

      {!isSms ? (
        <>
          <Text style={styles.label}>Date</Text>
          <Pressable
            style={styles.input}
            accessibilityRole="button"
            onPress={() =>
              pickDate(date, d => setDate(keepTime(d, date)), new Date())
            }>
            <Text style={styles.inputText}>{formatDate(date)}</Text>
          </Pressable>
        </>
      ) : null}

      <Text style={styles.label}>Merchant</Text>
      <TextInput
        style={styles.input}
        value={merchant}
        onChangeText={setMerchant}
        placeholder="Optional"
        placeholderTextColor={colors.textLight}
        maxLength={60}
        accessibilityLabel="Merchant"
      />

      {!isSms ? (
        <>
          <Text style={styles.label}>Account</Text>
          <View style={styles.wrap}>
            {[CASH_ACCOUNT, ...accounts.filter(a => a !== CASH_ACCOUNT)].map(
              a => (
                <Chip
                  key={a}
                  label={a}
                  selected={a === account}
                  onPress={() => setAccount(a)}
                />
              ),
            )}
          </View>
        </>
      ) : null}

      <Text style={styles.label}>Note</Text>
      <TextInput
        style={styles.input}
        value={note}
        onChangeText={setNote}
        placeholder="Optional"
        placeholderTextColor={colors.textLight}
        maxLength={200}
        accessibilityLabel="Note"
      />

      <Button
        label="Save"
        disabled={amount === null}
        onPress={() =>
          amount !== null &&
          onSave({
            type,
            amount,
            category,
            note: note.trim(),
            date,
            merchant: merchant.trim(),
            account,
          })
        }
      />
      {isSms ? (
        <Button label="Not a transaction" kind="danger" onPress={onHide} />
      ) : null}
      {isSms && transaction?.edited ? (
        <Button label="Undo my changes" kind="plain" onPress={onReset} />
      ) : null}
      {transaction?.source === 'manual' ? (
        <Button label="Delete" kind="danger" onPress={onDelete} />
      ) : null}
    </Sheet>
  );
};

/** Keeps the time of day when only the date changes. */
const keepTime = (day: Date, time: Date) =>
  new Date(
    day.getFullYear(),
    day.getMonth(),
    day.getDate(),
    time.getHours(),
    time.getMinutes(),
  );

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    original: {
      color: c.textMuted,
      fontSize: 13,
      backgroundColor: c.input,
      borderRadius: 10,
      padding: 10,
      marginBottom: 4,
    },
    label: {
      color: c.textSecondary,
      fontWeight: '600',
      marginTop: 12,
      marginBottom: 4,
    },
    wrap: {flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4},
    input: {
      backgroundColor: c.input,
      borderRadius: 10,
      paddingHorizontal: 12,
      paddingVertical: 10,
      color: c.text,
      fontSize: 16,
      marginBottom: 4,
    },
    inputText: {color: c.text, fontSize: 16},
    error: {color: c.debit, fontSize: 13},
  });
