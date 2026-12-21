import {useMemo, useState} from 'react';
import {Transaction, DateFilter, DateRange, TypeFilter} from '../types';
import {
  isDateInFilterRange,
  isInDateRange,
  isOutflow,
  matchesSearch,
} from '../utils';

interface UseFilterProps {
  transactions: Transaction[];
}

export const useFilters = ({transactions}: UseFilterProps) => {
  const [dateFilter, setDateFilter] = useState<DateFilter>('All');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('All');
  const [search, setSearch] = useState('');
  /** Null shows every account. */
  const [account, setAccount] = useState<string | null>(null);
  const [range, setRange] = useState<DateRange>({from: null, to: null});

  const filteredTransactions = useMemo(
    () =>
      transactions.filter(txn => {
        if (
          !isDateInFilterRange(txn.date, dateFilter) ||
          !isInDateRange(txn.date, range)
        ) {
          return false;
        }
        if (account && txn.account !== account) {
          return false;
        }
        if (!matchesSearch(txn, search)) {
          return false;
        }
        if (typeFilter === 'Debit') {
          return isOutflow(txn);
        }
        if (typeFilter === 'Credit') {
          return !isOutflow(txn);
        }
        return true;
      }),
    [transactions, dateFilter, typeFilter, range, search, account],
  );

  return {
    dateFilter,
    typeFilter,
    search,
    range,
    account,
    filteredTransactions,
    setDateFilter,
    setTypeFilter,
    setSearch,
    setRange,
    setAccount,
  };
};
