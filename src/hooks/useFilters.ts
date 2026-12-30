import {useMemo, useState} from 'react';
import {Transaction, DateRange, TypeFilter} from '../types';
import {currencyCode, isInDateRange, matchesSearch} from '../utils';
import {ofType} from '../services/period';

/** What to show, when another screen opens the list. Anything left out is cleared. */
export interface ShowOnly {
  type?: TypeFilter;
  search?: string;
  account?: string;
  category?: string;
  /** A currency code. NPR stands for Nepali rupees. */
  currency?: string;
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
  /** Set from Insights only. Null shows every currency. */
  const [currency, setCurrency] = useState<string | null>(null);
  const [range, setRange] = useState<DateRange>({from: null, to: null});

  const filteredTransactions = useMemo(
    () =>
      ofType(transactions, typeFilter).filter(
        txn =>
          isInDateRange(txn.date, range) &&
          (!account || txn.account === account) &&
          (!category || txn.category === category) &&
          (!currency || currencyCode(txn.currency) === currency) &&
          matchesSearch(txn, search),
      ),
    [transactions, typeFilter, range, search, account, category, currency],
  );

  const showOnly = (only: ShowOnly) => {
    setTypeFilter(only.type ?? 'All');
    setSearch(only.search ?? '');
    setAccount(only.account ?? null);
    setCategory(only.category ?? null);
    setCurrency(only.currency ?? null);
    setRange(only.range ?? {from: null, to: null});
  };

  /** Back from what Insights opened, keeping the dates and the search. */
  const showAll = () => {
    setCategory(null);
    setCurrency(null);
  };

  return {
    typeFilter,
    search,
    range,
    account,
    category,
    currency,
    filteredTransactions,
    setTypeFilter,
    setSearch,
    setRange,
    setAccount,
    showAll,
    showOnly,
  };
};
