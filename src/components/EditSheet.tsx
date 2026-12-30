import React, {useEffect, useState} from 'react';
import {StyleSheet, TextInput, View} from 'react-native';
import {useTheme} from '../state/settings';
import {FONTS} from '../theme';
import {Transaction} from '../types';
import {TransactionCategory} from '../constants';
import {CASH_ACCOUNT} from '../services/enrich';
import {nameOf} from '../services/describe';
import {dayLabel} from '../services/period';
import {CURRENCY_NAMES, isOutflow, parseAmountInput} from '../utils';
import {
  ALL_CATEGORIES,
  SIDES,
  Side,
  TransactionFormValues,
  keepTime,
  typeFor,
} from './form';
import {DateSheet} from './DateSheet';
import {AmountInput} from './ui/Amount';
import {Button} from './ui/Button';
import {Card, CardHeader} from './ui/Card';
import {Field} from './ui/Row';
import {Segmented} from './ui/Segmented';
import {Choices, Sheet} from './ui/Sheet';
import {Txt} from './ui/Txt';

interface EditSheetProps {
  visible: boolean;
  /** The transaction to edit. Kept while the panel closes. */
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
  /** Oldest day that can be picked. */
  oldest: Date;
}

const two = (n: number) => String(n).padStart(2, '0');

export const EditSheet: React.FC<EditSheetProps> = ({
  visible,
  transaction,
  onClose,
  onSave,
  onHide,
  onReset,
  onDelete,
  accounts,
  oldest,
}) => {
  const colors = useTheme();
  const isSms = transaction?.source === 'sms';
  const [side, setSide] = useState<Side>('Expense');
  const [text, setText] = useState('');
  const [category, setCategory] = useState<TransactionCategory>('Payment');
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [account, setAccount] = useState(CASH_ACCOUNT);
  const [date, setDate] = useState(() => new Date());
  const [panel, setPanel] = useState<'Category' | 'Account' | 'Date' | null>(
    null,
  );

  useEffect(() => {
    if (visible && transaction) {
      setSide(isOutflow(transaction) ? 'Expense' : 'Income');
      setText(String(transaction.amount));
      setCategory(transaction.category);
      setName(nameOf(transaction));
      setNote(transaction.note ?? '');
      setAccount(transaction.account ?? CASH_ACCOUNT);
      setDate(transaction.date);
      setPanel(null);
    }
  }, [visible, transaction]);

  if (!transaction) {
    return null;
  }
  const amount = parseAmountInput(text);
  const closePanel = () => setPanel(null);
  const unchanged =
    category === transaction.category &&
    (side === 'Expense') === isOutflow(transaction);
  const save = () => {
    if (amount !== null) {
      onSave({
        type: unchanged ? transaction.type : typeFor(side, category),
        amount,
        category,
        note: note.trim(),
        date,
        merchant: name.trim(),
        account,
      });
    }
  };
  const input = (
    label: string,
    placeholder: string,
    value: string,
    onChange: (t: string) => void,
    maxLength: number,
  ) => (
    <TextInput
      value={value}
      onChangeText={onChange}
      placeholder={placeholder}
      placeholderTextColor={colors.soft}
      selectionColor={colors.soft}
      cursorColor={colors.ink}
      underlineColorAndroid="transparent"
      maxLength={maxLength}
      accessibilityLabel={label}
      style={[styles.input, {color: colors.ink}]}
    />
  );

  return (
    <Sheet visible={visible} title="Edit transaction" onClose={onClose}>
      <Card>
        <Segmented options={SIDES} value={side} onChange={setSide} />
        <View style={styles.amount}>
          <AmountInput
            value={text}
            onChange={setText}
            label="Amount"
            out={side === 'Expense'}
            currency={transaction.currency}
          />
          {amount === null ? (
            <Txt size={13} color="danger" style={styles.center}>
              Enter an amount above 0, like 1250 or 1250.50
            </Txt>
          ) : transaction.currency ? (
            <Txt size={13} color="mid" style={styles.center}>
              {CURRENCY_NAMES[transaction.currency]}, not in your totals
            </Txt>
          ) : null}
        </View>
      </Card>
      <Card style={styles.fields}>
        <Field first label="Name">
          {input('Name', 'Add a name', name, setName, 60)}
        </Field>
        <Field
          label="Category"
          value={category}
          onPress={() => setPanel('Category')}
        />
        {isSms ? null : (
          <>
            <Field
              label="Account"
              value={account}
              onPress={() => setPanel('Account')}
            />
            <Field
              label="Date"
              value={dayLabel(date)}
              onPress={() => setPanel('Date')}
            />
          </>
        )}
        <Field label="Note">
          {input('Note', 'Add a note', note, setNote, 200)}
        </Field>
      </Card>
      {isSms ? (
        <Card style={styles.sms}>
          <CardHeader
            title={`SMS from ${transaction.address}`}
            right={
              <Txt size={14} color="mid">
                {dayLabel(transaction.date)}, {two(transaction.date.getHours())}
                :{two(transaction.date.getMinutes())}
              </Txt>
            }
          />
          <Txt size={14} weight={400} color="mid" style={styles.message}>
            {transaction.message}
          </Txt>
        </Card>
      ) : null}
      <Button label="Save" disabled={amount === null} onPress={save} />
      {isSms ? (
        <>
          {transaction.edited ? (
            <Button kind="text" label="Undo my changes" onPress={onReset} />
          ) : null}
          <Button
            kind="danger"
            label="This isn't a transaction"
            onPress={onHide}
          />
        </>
      ) : (
        <Button kind="danger" label="Delete" onPress={onDelete} />
      )}

      <Sheet
        visible={panel === 'Category'}
        title="Category"
        onClose={closePanel}>
        <Choices
          options={ALL_CATEGORIES.map(c => ({key: c, label: c}))}
          selected={category}
          onPick={c => {
            setCategory(c as TransactionCategory);
            closePanel();
          }}
        />
      </Sheet>
      <Sheet visible={panel === 'Account'} title="Account" onClose={closePanel}>
        <Choices
          options={[
            CASH_ACCOUNT,
            ...accounts.filter(a => a !== CASH_ACCOUNT),
          ].map(a => ({key: a, label: a}))}
          selected={account}
          onPick={a => {
            setAccount(a);
            closePanel();
          }}
        />
      </Sheet>
      <DateSheet
        single
        visible={panel === 'Date'}
        from={date}
        to={date}
        oldest={oldest}
        onClose={closePanel}
        onPick={d => {
          setDate(keepTime(d, date));
          closePanel();
        }}
      />
    </Sheet>
  );
};

const styles = StyleSheet.create({
  amount: {marginTop: 12},
  center: {textAlign: 'center'},
  fields: {paddingVertical: 3},
  input: {
    flex: 1,
    textAlign: 'right',
    fontFamily: FONTS[600],
    fontSize: 15,
    minHeight: 48,
    padding: 0,
    includeFontPadding: false,
  },
  sms: {gap: 4},
  message: {lineHeight: 20},
});
