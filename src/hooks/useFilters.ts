import {useMemo, useState} from 'react';
import {Transaction, DateFilter, TypeFilter} from '../types';
import {isDateInFilterRange, isOutflow} from '../utils';

interface UseFilterProps {
  transactions: Transaction[];
}

export const useFilters = ({transactions}: UseFilterProps) => {
  const [dateFilter, setDateFilter] = useState<DateFilter>('All');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('All');

  const filteredTransactions = useMemo(
    () =>
      transactions.filter(txn => {
        if (!isDateInFilterRange(txn.date, dateFilter)) {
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
    [transactions, dateFilter, typeFilter],
  );

  return {dateFilter, typeFilter, filteredTransactions, setDateFilter, setTypeFilter};
};
