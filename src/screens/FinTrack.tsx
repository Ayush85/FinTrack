import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {
  FilterTabs,
  GradientBackground,
  ExportPeriod,
  Header,
  InsightsCharts,
  InsightsView,
  SearchBar,
  SettingsView,
  StatisticsSection,
  Tab,
  TabBar,
  TransactionForm,
  TransactionFormValues,
  TransactionList,
} from '../components';
import {DebugSmsExport} from '../components/DebugSmsExport';
import {useFilters, useTransactions} from '../hooks';
import {TransactionService} from '../services/transactionService';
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
import {exportCsv, exportPdf} from '../services/exporter';
import {updateWidget} from '../services/widget';
import {Chip} from '../components/ui/Chip';
import {useSettings, useThemedStyles} from '../state/settings';
import {Palette} from '../theme';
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

/** Null when closed, 'new' when adding, or the transaction being edited. */
type FormState = null | 'new' | Transaction;

/**
 * The app shell. Home stays as simple as before; search, adding and settings live in
 * their own tabs.
 */
const FinTrack: React.FC = () => {
  const styles = useThemedStyles(makeStyles);
  const {
    allTransactions,
    originals,
    analysis,
    refreshing,
    loading,
    error,
    fetchTransactions,
  } = useTransactions();
  const home = useFilters({transactions: allTransactions});
  const list = useFilters({transactions: allTransactions});
  const {data, change} = useUserData();
  const [tab, setTab] = useState<Tab>('Home');
  const [form, setForm] = useState<FormState>(null);
  const editing = form && form !== 'new' ? form : null;
  const closeForm = () => setForm(null);
  const openForm = useCallback((txn: Transaction) => setForm(txn), []);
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
  const alerts: Tab[] = budgets.some(b => b.status !== 'ok')
    ? ['Insights']
    : [];

  const save = (v: TransactionFormValues) => {
    if (!editing) {
      change(d => addManual(d, {...v, date: v.date.getTime()}));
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

  const emptyState = error ? (
    <View style={styles.message}>
      <Text style={styles.messageText}>{error.message}</Text>
      <Pressable
        accessibilityRole="button"
        style={styles.button}
        onPress={
          error.permissionBlocked
            ? TransactionService.openSettings
            : fetchTransactions
        }>
        <Text style={styles.buttonText}>
          {error.permissionBlocked ? 'Open Settings' : 'Try again'}
        </Text>
      </Pressable>
    </View>
  ) : (
    <View style={styles.message}>
      <Text style={styles.messageText}>No transactions found.</Text>
    </View>
  );
  // With manual entries a list is not empty, so show a read error above it.
  const banner = (count: number) =>
    error && count > 0 ? (
      <Text style={[styles.messageText, styles.banner]}>{error.message}</Text>
    ) : null;

  let body: React.ReactNode;
  if (tab === 'Insights') {
    body = (
      <InsightsView
        budgets={budgets}
        accounts={accounts}
        onSetBudget={(key, limit) => change(d => setBudget(d, key, limit))}>
        <InsightsCharts trend={trend} shares={shares} recurring={recurring} />
      </InsightsView>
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
      <ActivityIndicator
        style={styles.loader}
        size="large"
        color={styles.loaderColor.color}
      />
    );
  } else if (tab === 'Home') {
    body = (
      <TransactionList
        data={home.filteredTransactions}
        refreshing={refreshing}
        onRefresh={fetchTransactions}
        onPressItem={openForm}
        empty={emptyState}
        header={
          <>
            <Header />
            {__DEV__ && <DebugSmsExport />}
            <StatisticsSection
              analysis={analysis}
              onFilterChange={home.setDateFilter}
              activeFilter={home.dateFilter}
            />
            <Text style={styles.title}>Transactions</Text>
            <FilterTabs
              activeFilter={home.typeFilter}
              onFilterChange={home.setTypeFilter}
            />
            {banner(home.filteredTransactions.length)}
          </>
        }
      />
    );
  } else {
    body = (
      <>
        <TransactionList
          data={list.filteredTransactions}
          refreshing={refreshing}
          onRefresh={fetchTransactions}
          onPressItem={openForm}
          empty={emptyState}
          header={
            <>
              <Text style={[styles.title, styles.pageTitle]}>Transactions</Text>
              <SearchBar
                search={list.search}
                onSearch={list.setSearch}
                range={list.range}
                onRange={list.setRange}
              />
              <FilterTabs
                activeFilter={list.typeFilter}
                onFilterChange={list.setTypeFilter}
              />
              {accountNames.length > 1 ? (
                <View style={styles.accounts}>
                  <Chip
                    label="All accounts"
                    selected={list.account === null}
                    onPress={() => list.setAccount(null)}
                  />
                  {accountNames.map(a => (
                    <Chip
                      key={a}
                      label={a}
                      selected={list.account === a}
                      onPress={() =>
                        list.setAccount(list.account === a ? null : a)
                      }
                    />
                  ))}
                </View>
              ) : null}
              {banner(list.filteredTransactions.length)}
            </>
          }
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add a transaction"
          style={styles.fab}
          onPress={() => setForm('new')}>
          <Text style={styles.fabText}>+</Text>
        </Pressable>
      </>
    );
  }

  return (
    <GradientBackground>
      {/* Edge-to-edge is always on from Android 15; keep content clear of the system bars. */}
      <SafeAreaView
        style={styles.safeArea}
        edges={['top', 'bottom', 'left', 'right']}>
        <View style={styles.safeArea}>{body}</View>
        <TabBar active={tab} onChange={setTab} alerts={alerts} />
      </SafeAreaView>
      <TransactionForm
        visible={form !== null}
        transaction={editing}
        onClose={closeForm}
        accounts={accountNames}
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
    </GradientBackground>
  );
};

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    safeArea: {flex: 1},
    loader: {flex: 1},
    loaderColor: {color: c.onAccent},
    title: {
      fontSize: 20,
      fontWeight: 'bold',
      marginLeft: 20,
      marginTop: 10,
      marginBottom: 5,
      color: c.text,
    },
    pageTitle: {fontSize: 26, marginTop: 24},
    message: {alignItems: 'center', paddingHorizontal: 32, paddingVertical: 24},
    messageText: {
      color: c.textSecondary,
      fontSize: 15,
      textAlign: 'center',
      marginBottom: 12,
    },
    banner: {marginHorizontal: 24},
    accounts: {flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: 12},
    button: {
      backgroundColor: c.activeTab,
      borderRadius: 20,
      paddingHorizontal: 20,
      paddingVertical: 10,
    },
    buttonText: {color: c.onAccent, fontWeight: '600'},
    fab: {
      position: 'absolute',
      right: 20,
      bottom: 20,
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: c.activeTab,
      alignItems: 'center',
      justifyContent: 'center',
      elevation: 6,
      shadowColor: '#000',
      shadowOpacity: 0.25,
      shadowRadius: 6,
    },
    fabText: {color: c.onAccent, fontSize: 30, lineHeight: 34},
  });

export default FinTrack;
