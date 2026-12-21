import {useCallback, useEffect, useMemo, useState} from 'react';
import {AppState} from 'react-native';
import {Transaction} from '../types';
import {
  SmsPermissionError,
  TransactionService,
} from '../services/transactionService';
import {analyzeTransactions} from '../utils';
import {applyUserData} from '../services/userData';
import {useUserData} from '../state/userData';

export type LoadError = {
  message: string;
  permissionBlocked: boolean;
  permissionDenied: boolean;
};

export const useTransactions = () => {
  const [smsTransactions, setSmsTransactions] = useState<Transaction[]>([]);
  const {data: userData} = useUserData();
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<LoadError | null>(null);

  const fetchTransactions = useCallback(async () => {
    setRefreshing(true);
    try {
      const transactions = await TransactionService.getTransactions();
      setSmsTransactions(transactions);
      setError(null);
    } catch (err) {
      const isPerm = err instanceof SmsPermissionError;
      setError({
        message:
          err instanceof Error
            ? err.message
            : 'Something went wrong while reading SMS.',
        permissionBlocked: isPerm && err.blocked,
        permissionDenied: isPerm,
      });
    } finally {
      setRefreshing(false);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  // Reload when the user comes back from Settings after allowing SMS access.
  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active' && error?.permissionBlocked) {
        fetchTransactions();
      }
    });
    return () => sub.remove();
  }, [error, fetchTransactions]);

  const allTransactions = useMemo(
    () => applyUserData(smsTransactions, userData),
    [smsTransactions, userData],
  );
  /** SMS transactions as the parser read them, before the user's edits. */
  const originals = useMemo(
    () => new Map(smsTransactions.map(t => [t.id, t])),
    [smsTransactions],
  );
  const analysis = useMemo(
    () => analyzeTransactions(allTransactions),
    [allTransactions],
  );

  return {
    allTransactions,
    originals,
    analysis,
    refreshing,
    loading,
    error,
    fetchTransactions,
  };
};
