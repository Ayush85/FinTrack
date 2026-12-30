import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Keyboard,
  StyleSheet,
  View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {
  AddScreen,
  Backdrop,
  EditSheet,
  ExportPeriod,
  HomeView,
  InsightsView,
  Notice,
  SettingsView,
  Tab,
  TabBar,
  TransactionFormValues,
  TransactionsView,
  WelcomeScreen,
} from '../components';
import {useFilters, useTransactions} from '../hooks';
import {
  addManual,
  deleteManual,
  editSms,
  hiddenCount,
  resetSms,
  setBudget,
  unhideAll,
  updateManual,
} from '../services/userData';
import {useUserData} from '../state/userData';
import {accountSummaries, budgetProgress} from '../services/insights';
import {enrich} from '../services/enrich';
import {
  categoryShares,
  detectRecurring,
  monthlyTrend,
} from '../services/analytics';
import {inPeriod, oldestDay, periodAt} from '../services/period';
import {foreignTotals} from '../utils';
import {exportCsv, exportPdf} from '../services/exporter';
import {updateWidget} from '../services/widget';
import {useSettings, useTheme} from '../state/settings';
import {Transaction} from '../types';

const inExportPeriod = (
  t: Transaction,
  period: ExportPeriod,
  now = new Date(),
) => {
  if (period === 'All') {
    return true;
  }
  const back = period === 'This month' ? 0 : 2;
  return t.date >= new Date(now.getFullYear(), now.getMonth() - back, 1);
};

/** The app shell: four tabs, and the add screen and edit panel over them. */
const FinTrack: React.FC = () => {
  const colors = useTheme();
  const insets = useSafeAreaInsets();
  const {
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
  } = useTransactions();
  const filters = useFilters({transactions: allTransactions});
  const {data, change} = useUserData();
  const [tab, setTab] = useState<Tab>('Home');
  const [form, setForm] = useState<'add' | 'edit' | null>(null);
  /** Kept after the panel closes, so it does not go blank while it fades. */
  const [editing, setEditing] = useState<Transaction | null>(null);
  const closeForm = () => setForm(null);
  // Leaves the search box first, or its keyboard comes back when the form closes.
  const openForm = useCallback((txn: Transaction) => {
    Keyboard.dismiss();
    setEditing(txn);
    setForm('edit');
  }, []);
  // Back closes the keyboard, then goes to Home, then leaves the app.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (Keyboard.isVisible()) {
        Keyboard.dismiss();
        return true;
      }
      if (tab !== 'Home') {
        setTab('Home');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [tab]);
  const oldest = useMemo(() => oldestDay(allTransactions), [allTransactions]);
  const budgets = useMemo(
    () => budgetProgress(allTransactions, data.budgets),
    [allTransactions, data.budgets],
  );
  const accounts = useMemo(
    () => accountSummaries(allTransactions),
    [allTransactions],
  );
  const accountNames = useMemo(
    () =>
      [...new Set(allTransactions.map(t => t.account ?? ''))]
        .filter(Boolean)
        .sort(),
    [allTransactions],
  );
  const {settings} = useSettings();
  useEffect(() => {
    if (!loading) {
      updateWidget(analysis, settings.appLock);
    }
  }, [analysis, loading, settings.appLock]);
  const trend = useMemo(() => monthlyTrend(allTransactions), [allTransactions]);
  const shares = useMemo(
    () => categoryShares(allTransactions),
    [allTransactions],
  );
  const recurring = useMemo(
    () => detectRecurring(allTransactions),
    [allTransactions],
  );
  const foreign = useMemo(
    () =>
      foreignTotals(inPeriod(allTransactions, periodAt('Month', new Date()))),
    [allTransactions],
  );
  const alerts: Tab[] = budgets.some(b => b.status !== 'ok')
    ? ['Insights']
    : [];

  const save = (v: TransactionFormValues) => {
    if (form === 'add') {
      change(d => addManual(d, {...v, date: v.date.getTime()}));
    } else if (!editing) {
      return;
    } else if (editing.source === 'manual') {
      change(d =>
        updateManual(d, {...v, id: editing.id, date: v.date.getTime()}),
      );
    } else {
      const original = originals.get(editing.id);
      if (original) {
        const {type, amount, category} = v;
        // Keep the merchant only when the user changed it from the automatic one.
        const merchant =
          v.merchant && v.merchant !== enrich(original).merchant
            ? v.merchant
            : undefined;
        change(d =>
          editSms(d, original, {
            type,
            amount,
            category,
            note: v.note || undefined,
            merchant,
          }),
        );
      }
    }
    closeForm();
  };

  const hide = () => {
    const original = editing && originals.get(editing.id);
    if (original) {
      change(d =>
        editSms(d, original, {...d.edits[original.id], hidden: true}),
      );
    }
    closeForm();
  };

  const notice =
    problem === 'sms-off' ? (
      <Notice
        title="SMS is off"
        text="New transactions won't show up"
        action="Turn on"
        onPress={turnOnSms}
      />
    ) : problem === 'read' ? (
      <Notice
        title="Couldn't read SMS"
        text="The list may be out of date"
        action="Try again"
        onPress={refresh}
      />
    ) : null;

  if (firstOpen) {
    return (
      <Backdrop>
        <WelcomeScreen onAllow={allowSms} onSkip={skipSms} />
      </Backdrop>
    );
  }

  const list = {
    oldest,
    refreshing,
    onRefresh: refresh,
    onPressItem: openForm,
    notice,
  };
  let body: React.ReactNode;
  if (tab === 'Insights') {
    body = (
      <InsightsView
        transactions={allTransactions}
        onPressItem={openForm}
        onShowOnly={only => {
          filters.showOnly(only);
          setTab('Transactions');
        }}
        budgets={budgets}
        accounts={accounts}
        trend={trend}
        shares={shares}
        recurring={recurring}
        foreign={foreign}
        onSetBudget={(key, limit) => change(d => setBudget(d, key, limit))}
      />
    );
  } else if (tab === 'Settings') {
    body = (
      <SettingsView
        hiddenCount={hiddenCount(data)}
        onUnhideAll={() => change(unhideAll)}
        onExport={async (kind, period) => {
          const rows = allTransactions.filter(t => inExportPeriod(t, period));
          if (kind === 'csv') {
            await exportCsv(rows);
          } else {
            await exportPdf(rows, period.toLowerCase());
          }
        }}
      />
    );
  } else if (loading) {
    body = (
      <ActivityIndicator style={styles.fill} size="large" color={colors.ink} />
    );
  } else if (tab === 'Home') {
    body = <HomeView transactions={allTransactions} {...list} />;
  } else {
    body = (
      <TransactionsView filters={filters} accounts={accountNames} {...list} />
    );
  }

  return (
    <Backdrop>
      {/* Edge-to-edge is on, so keep content clear of the status bar and side cut-outs. */}
      <View
        style={[
          styles.fill,
          {
            paddingTop: insets.top,
            paddingLeft: insets.left,
            paddingRight: insets.right,
          },
        ]}>
        <View style={styles.fill}>{body}</View>
        <TabBar
          active={tab}
          onChange={setTab}
          onAdd={() => {
            Keyboard.dismiss();
            setForm('add');
          }}
          alerts={alerts}
        />
      </View>
      <AddScreen
        visible={form === 'add'}
        onClose={closeForm}
        onSave={save}
        accounts={accountNames}
        oldest={oldest}
      />
      <EditSheet
        visible={form === 'edit'}
        transaction={editing}
        onClose={closeForm}
        accounts={accountNames}
        oldest={oldest}
        onSave={save}
        onHide={hide}
        onReset={() => {
          editing && change(d => resetSms(d, editing.id));
          closeForm();
        }}
        onDelete={() => {
          editing && change(d => deleteManual(d, editing.id));
          closeForm();
        }}
      />
    </Backdrop>
  );
};

const styles = StyleSheet.create({fill: {flex: 1}});

export default FinTrack;
