import {useMemo, useState} from 'react';
import {Transaction, DateRange, TypeFilter} from '../types';
import {isInDateRange, matchesSearch} from '../utils';
import {ofType} from '../services/period';

/** What to show, when another screen opens the list. Anything left out is cleared. */
export interface ShowOnly {
  type?: TypeFilter;
  search?: string;
  account?: string;
  category?: string;
  range?: DateRange;
}

interface UseFilterProps {
  transactions: Transaction[];
}

/** Search and filters of the Transactions tab. */
export const useFilters = ({transactions}: UseFilterProps) => {
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('All');
  const [search, setSearch] = useState('');
  /** Null shows every account. */
  const [account, setAccount] = useState<string | null>(null);
  /** Set from Insights only. Null shows every category. */
  const [category, setCategory] = useState<string | null>(null);
  const [range, setRange] = useState<DateRange>({from: null, to: null});

  const filteredTransactions = useMemo(
    () =>
      ofType(transactions, typeFilter).filter(
        txn =>
          isInDateRange(txn.date, range) &&
          (!account || txn.account === account) &&
          (!category || txn.category === category) &&
          matchesSearch(txn, search),
      ),
    [transactions, typeFilter, range, search, account, category],
  );

  const showOnly = (only: ShowOnly) => {
    setTypeFilter(only.type ?? 'All');
    setSearch(only.search ?? '');
    setAccount(only.account ?? null);
    setCategory(only.category ?? null);
    setRange(only.range ?? {from: null, to: null});
  };

  return {
    typeFilter,
    search,
    range,
    account,
    category,
    filteredTransactions,
    setTypeFilter,
    setSearch,
    setRange,
    setAccount,
    setCategory,
    showOnly,
  };
};
