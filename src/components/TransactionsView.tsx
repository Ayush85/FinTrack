import React, {useState} from 'react';
import {
  Keyboard,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import {useFilters} from '../hooks';
import {useTheme, useThemedStyles} from '../state/settings';
import {FONTS, Palette, RADIUS, TOP_BAR} from '../theme';
import {Transaction, TypeFilter} from '../types';
import {
  addDays,
  monthLabel,
  periodAt,
  periodFromRange,
  rangeLabel,
} from '../services/period';
import {DateSheet} from './DateSheet';
import {Empty} from './Notice';
import {TransactionList} from './TransactionList';
import {Button} from './ui/Button';
import {Icon} from './ui/Icon';
import {Segmented} from './ui/Segmented';
import {Choices, Sheet} from './ui/Sheet';
import {TopBar} from './ui/TopBar';
import {Txt} from './ui/Txt';

const TYPES: Array<{value: TypeFilter; label: string}> = [
  {value: 'All', label: 'All'},
  {value: 'Debit', label: 'Spent'},
  {value: 'Credit', label: 'Received'},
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
  const {range, account, search, filteredTransactions: shown} = filters;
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
  const filtered = Boolean(
    range.from || account || search || filters.typeFilter !== 'All',
  );

  return (
    <>
      <TopBar
        title="Transactions"
        detail={
          <Pressable
            accessibilityRole="button"
            accessibilityHint="Opens a calendar"
            onPress={() => openPanel('dates')}
            style={styles.dates}>
            <Txt
              size={14}
              weight={600}
              numberOfLines={1}
              maxFontSizeMultiplier={1.15}>
              {dates}
            </Txt>
            <Icon name="drop" size={18} />
          </Pressable>
        }
      />
      <TransactionList
        data={shown}
        refreshing={refreshing}
        onRefresh={onRefresh}
        onPressItem={onPressItem}
        header={
          <>
            <View style={styles.row}>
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
              {accounts.length > 1 ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    account ? `Account: ${account}` : 'Filter by account'
                  }
                  onPress={() => openPanel('account')}
                  style={[
                    styles.control,
                    styles.filter,
                    !!account && styles.filterOn,
                  ]}>
                  <Icon
                    name="filter"
                    size={20}
                    color={account ? 'onAccent' : 'ink'}
                  />
                </Pressable>
              ) : null}
            </View>
            <Segmented
              options={TYPES}
              value={filters.typeFilter}
              onChange={filters.setTypeFilter}
            />
            {notice}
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
      <Sheet
        visible={panel === 'account'}
        title="Account"
        onClose={closePanel}>
        <Choices
          options={[
            {key: ALL_ACCOUNTS, label: 'All accounts'},
            ...accounts.map(a => ({key: a, label: a})),
          ]}
          selected={account ?? ALL_ACCOUNTS}
          onPick={a => filters.setAccount(a || null)}
        />
        <Button label={`Show ${shown.length}`} onPress={closePanel} />
      </Sheet>
    </>
  );
};

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    dates: {
      height: TOP_BAR,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 2,
      flexShrink: 1,
      marginRight: -4,
    },
    row: {flexDirection: 'row', gap: 8},
    control: {
      height: 48,
      borderRadius: RADIUS.control,
      borderWidth: 1,
      borderColor: c.edge,
      backgroundColor: c.control,
    },
    search: {
      flex: 1,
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
    filter: {width: 48, alignItems: 'center', justifyContent: 'center'},
    filterOn: {backgroundColor: c.accent, borderColor: c.accent},
  });
