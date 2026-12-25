import {useMemo, useState} from 'react';
import {Transaction, DateRange, TypeFilter} from '../types';
import {isInDateRange, matchesSearch} from '../utils';
import {ofType} from '../services/period';

interface UseFilterProps {
  transactions: Transaction[];
}

/** Search and filters of the Transactions tab. */
export const useFilters = ({transactions}: UseFilterProps) => {
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('All');
  const [search, setSearch] = useState('');
  /** Null shows every account. */
  const [account, setAccount] = useState<string | null>(null);
  const [range, setRange] = useState<DateRange>({from: null, to: null});

  const filteredTransactions = useMemo(
    () =>
      ofType(transactions, typeFilter).filter(
        txn =>
          isInDateRange(txn.date, range) &&
          (!account || txn.account === account) &&
          matchesSearch(txn, search),
      ),
    [transactions, typeFilter, range, search, account],
  );

  return {
    typeFilter,
    search,
    range,
    account,
    filteredTransactions,
    setTypeFilter,
    setSearch,
    setRange,
    setAccount,
  };
};
