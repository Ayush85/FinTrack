import {useCallback, useEffect, useMemo, useState} from 'react';
import {AppState} from 'react-native';
import {Transaction} from '../types';
import {TransactionService} from '../services/transactionService';
import {analyzeTransactions} from '../utils';
import {applyUserData} from '../services/userData';
import {useUserData} from '../state/userData';

/** `sms-off`: no access to SMS. `read`: reading them failed. */
export type LoadProblem = 'sms-off' | 'read' | null;

export const useTransactions = () => {
  const [smsTransactions, setSmsTransactions] = useState<Transaction[]>([]);
  const {data: userData} = useUserData();
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [problem, setProblem] = useState<LoadProblem>(null);
  /** True until the user has seen the welcome screen, unless SMS access is already on. */
  const [firstOpen, setFirstOpen] = useState(false);

  const load = useCallback(async () => {
    try {
      const access = await TransactionService.smsAccess();
      setFirstOpen(access === 'new');
      if (access === 'granted') {
        setSmsTransactions(await TransactionService.getTransactions());
        setProblem(null);
      } else {
        setSmsTransactions([]);
        setProblem('sms-off');
      }
    } catch {
      setProblem('read');
    } finally {
      setLoading(false);
    }
  }, []);

  /** The same, with the pull-to-refresh spinner. */
  const refresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  useEffect(() => {
    load();
  }, [load]);

  // Look again when the user comes back from the phone's settings.
  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active' && problem === 'sms-off' && !firstOpen) {
        load();
      }
    });
    return () => sub.remove();
  }, [problem, firstOpen, load]);

  /** From the welcome screen: they know why, so show Android's question. */
  const allowSms = useCallback(async () => {
    try {
      await TransactionService.markExplained();
      if ((await TransactionService.requestSmsAccess()) === 'granted') {
        setLoading(true);
      }
    } finally {
      await load();
    }
  }, [load]);

  const skipSms = useCallback(async () => {
    await TransactionService.markExplained();
    await load();
  }, [load]);

  /** From the notice: ask again, or open the phone's settings when Android no longer asks. */
  const turnOnSms = useCallback(async () => {
    try {
      if ((await TransactionService.requestSmsAccess()) === 'blocked') {
        await TransactionService.openSettings();
        return;
      }
    } catch {
      // load() reports it.
    }
    await load();
  }, [load]);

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
    problem,
    firstOpen,
    refresh,
    allowSms,
    skipSms,
    turnOnSms,
  };
};
