import React, {useState} from 'react';
import {Keyboard, Pressable, StyleSheet, TextInput, View} from 'react-native';
import {useFilters} from '../hooks';
import {useTheme, useThemedStyles} from '../state/settings';
import {FONTS, Palette, RADIUS} from '../theme';
import {Transaction, TypeFilter} from '../types';
import {
  addDays,
  monthLabel,
  periodAt,
  periodFromRange,
  rangeLabel,
} from '../services/period';
import {CURRENCY_NAMES, ForeignCurrency} from '../utils';
import {DateSheet} from './DateSheet';
import {SIDE_ICONS} from './form';
import {Empty} from './Notice';
import {OnlyLine, TransactionList} from './TransactionList';
import {Button} from './ui/Button';
import {Icon} from './ui/Icon';
import {Segmented, SegmentedOption} from './ui/Segmented';
import {Choices, Sheet} from './ui/Sheet';
import {TopBar} from './ui/TopBar';
import {Txt} from './ui/Txt';

const TYPES: Array<SegmentedOption<TypeFilter>> = [
  {value: 'All', label: 'All'},
  {value: 'Debit', label: 'Expense', icon: SIDE_ICONS.Expense},
  {value: 'Credit', label: 'Income', icon: SIDE_ICONS.Income},
];
const ALL_ACCOUNTS = '';

interface TransactionsViewProps {
  /** Kept by the parent, so a search survives a look at another tab. */
  filters: ReturnType<typeof useFilters>;
  accounts: string[];
  oldest: Date;
  refreshing: boolean;
  onRefresh: () => void;
  onPressItem: (txn: Transaction) => void;
  notice: React.ReactNode;
}

/** Everything, with search and filters. */
export const TransactionsView: React.FC<TransactionsViewProps> = ({
  filters,
  accounts,
  oldest,
  refreshing,
  onRefresh,
  onPressItem,
  notice,
}) => {
  const styles = useThemedStyles(makeStyles);
  const colors = useTheme();
  const [panel, setPanel] = useState<'dates' | 'account' | null>(null);
  const openPanel = (name: 'dates' | 'account') => {
    Keyboard.dismiss();
    setPanel(name);
  };
  const closePanel = () => setPanel(null);
  const {
    range,
    account,
    category,
    currency,
    search,
    filteredTransactions: shown,
  } = filters;
  const now = new Date();
  const setMonth = (d: Date) => {
    filters.setRange(periodAt('Month', d));
    closePanel();
  };
  const dates =
    range.from && range.to
      ? periodFromRange(range.from, range.to).unit === 'Month'
        ? monthLabel(range.from)
        : rangeLabel(range.from, range.to)
      : 'All dates';
  const only =
    category ??
    (currency && currency in CURRENCY_NAMES
      ? CURRENCY_NAMES[currency as ForeignCurrency]
      : null);
  const filtered = Boolean(
    range.from ||
      account ||
      category ||
      currency ||
      search ||
      filters.typeFilter !== 'All',
  );

  const picker = (
    label: string,
    hint: string,
    on: boolean,
    name: 'dates' | 'account',
  ) => (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={hint}
      onPress={() => openPanel(name)}
      style={({pressed}) => [
        styles.control,
        styles.picker,
        on && styles.pickerOn,
        pressed && styles.pressed,
      ]}>
      <Txt
        size={14}
        weight={600}
        color={on ? 'onAccent' : 'ink'}
        numberOfLines={1}
        maxFontSizeMultiplier={1.15}
        style={styles.pickerText}>
        {label}
      </Txt>
      <Icon name="drop" size={18} color={on ? 'onAccent' : 'ink'} />
    </Pressable>
  );

  return (
    <>
      <TopBar title="Transactions" />
      <TransactionList
        data={shown}
        refreshing={refreshing}
        onRefresh={onRefresh}
        onPressItem={onPressItem}
        header={
          <>
            <View style={[styles.control, styles.search]}>
              <Icon name="search" size={20} color="soft" />
              <TextInput
                value={search}
                onChangeText={filters.setSearch}
                placeholder="Search"
                placeholderTextColor={colors.soft}
                selectionColor={colors.soft}
                cursorColor={colors.ink}
                underlineColorAndroid="transparent"
                returnKeyType="search"
                accessibilityLabel="Search transactions"
                style={styles.input}
              />
              {search ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Clear search"
                  hitSlop={14}
                  onPress={() => filters.setSearch('')}>
                  <Icon name="close" size={18} color="soft" />
                </Pressable>
              ) : null}
            </View>
            <View style={styles.row}>
              {picker(dates, 'Opens a calendar', !!range.from, 'dates')}
              {accounts.length > 1
                ? picker(
                    account ?? 'All accounts',
                    'Chooses an account',
                    !!account,
                    'account',
                  )
                : null}
            </View>
            <Segmented
              options={TYPES}
              value={filters.typeFilter}
              onChange={filters.setTypeFilter}
            />
            {notice}
            {only ? <OnlyLine what={only} onShowAll={filters.showAll} /> : null}
          </>
        }
        empty={
          filtered ? (
            <Empty title="Nothing found" text="Try other words or dates." />
          ) : (
            <Empty
              title="Nothing yet"
              text="Bank and wallet SMS show up here."
            />
          )
        }
      />
      <DateSheet
        visible={panel === 'dates'}
        from={range.from}
        to={range.to}
        oldest={oldest}
        onClose={closePanel}
        shortcuts={[
          {
            label: 'All dates',
            onPress: () => {
              filters.setRange({from: null, to: null});
              closePanel();
            },
          },
          {label: 'This month', onPress: () => setMonth(now)},
          {
            label: 'Last month',
            onPress: () =>
              setMonth(
                addDays(new Date(now.getFullYear(), now.getMonth(), 1), -1),
              ),
          },
        ]}
        onPick={(from, to) => {
          filters.setRange({from, to});
          closePanel();
        }}
      />
      <Sheet visible={panel === 'account'} title="Account" onClose={closePanel}>
        <Choices
          options={[
            {key: ALL_ACCOUNTS, label: 'All accounts'},
            ...accounts.map(a => ({key: a, label: a})),
          ]}
          selected={account ?? ALL_ACCOUNTS}
          onPick={a => filters.setAccount(a || null)}
        />
        <Button
          label={`Show ${shown.length} ${
            shown.length === 1 ? 'transaction' : 'transactions'
          }`}
          onPress={closePanel}
        />
      </Sheet>
    </>
  );
};

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    row: {flexDirection: 'row', gap: 8},
    control: {
      height: 48,
      borderRadius: RADIUS.control,
      borderWidth: 1,
      borderColor: c.edge,
      backgroundColor: c.control,
    },
    search: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingHorizontal: 14,
    },
    input: {
      flex: 1,
      height: 46,
      padding: 0,
      fontFamily: FONTS[500],
      fontSize: 16,
      includeFontPadding: false,
      color: c.ink,
    },
    picker: {
      flex: 1,
      height: 44,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 6,
      paddingLeft: 14,
      paddingRight: 10,
    },
    pickerOn: {backgroundColor: c.accent, borderColor: c.accent},
    pickerText: {flexShrink: 1},
    pressed: {opacity: 0.7},
  });
