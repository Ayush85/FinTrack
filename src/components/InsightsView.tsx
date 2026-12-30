import React, {useMemo, useState} from 'react';
import {Pressable, ScrollView, StyleSheet, View} from 'react-native';
import {TransactionCategory} from '../constants';
import {
  AccountSummary,
  ALL_SPENDING,
  BudgetProgress,
  dailyAllowance,
} from '../services/insights';
import {CategoryShare, MonthTotal, Recurring} from '../services/analytics';
import {
  MONTH_NAMES,
  dayLabel,
  inPeriod,
  ofType,
  periodAt,
  shortDate,
} from '../services/period';
import {ShowOnly} from '../hooks';
import {shortAccount} from '../services/describe';
import {Transaction} from '../types';
import {
  CURRENCY_NAMES,
  CurrencyTotal,
  HOME_CURRENCY,
  currencyCode,
  formatForeign,
  formatTotal,
  isHomeCurrency,
  moneyOf,
  parseAmountInput,
  signed,
} from '../utils';
import {useTheme, useThemedStyles} from '../state/settings';
import {Palette, SPACE} from '../theme';
import {ALL_CATEGORIES, CATEGORY_ICONS} from './form';
import {TransactionRow} from './TransactionList';
import {AmountInput, BigAmount} from './ui/Amount';
import {Button} from './ui/Button';
import {Card, CardHeader} from './ui/Card';
import {Icon} from './ui/Icon';
import {Row, Tile} from './ui/Row';
import {Choices, Sheet} from './ui/Sheet';
import {TopBar} from './ui/TopBar';
import {ColorName, Txt} from './ui/Txt';

interface InsightsViewProps {
  transactions: Transaction[];
  budgets: BudgetProgress[];
  accounts: AccountSummary[];
  trend: MonthTotal[];
  shares: CategoryShare[];
  recurring: Recurring[];
  /** This month's money in other currencies, each on its own. */
  foreign: CurrencyTotal[];
  onSetBudget: (key: string, limit: number) => void;
  onPressItem: (txn: Transaction) => void;
  /** Opens the Transactions tab with only these. */
  onShowOnly: (only: ShowOnly) => void;
}

const BUDGET_KEYS = [ALL_SPENDING, ...ALL_CATEGORIES];
const CHART_HEIGHT = 112;
/** Payments listed in a category before See all. */
const BIGGEST = 4;
const BUDGET_COLORS = {ok: 'soft', warn: 'warning', over: 'danger'} as const;

const overText = (b: BudgetProgress) =>
  b.spent > b.limit
    ? `${formatTotal(b.spent - b.limit)} over ${formatTotal(b.limit)}`
    : `All of ${formatTotal(b.limit)} used`;

const Bar: React.FC<{ratio: number; color: string; height?: number}> = ({
  ratio,
  color,
  height = 6,
}) => {
  const colors = useTheme();
  return (
    <View
      style={[
        base.track,
        {height, borderRadius: height / 2, backgroundColor: colors.sunk},
      ]}>
      <View
        style={{
          height,
          borderRadius: height / 2,
          width: `${Math.min(Math.max(ratio, 0), 1) * 100}%`,
          backgroundColor: color,
        }}
      />
    </View>
  );
};

/** What is left to spend under the All spending budget, or the month's total without one. */
const Hero: React.FC<{
  budget?: BudgetProgress;
  spent: number;
  onPress: () => void;
}> = ({budget, spent, onPress}) => {
  const colors = useTheme();
  if (!budget) {
    return (
      <Card>
        <CardHeader title="Spent this month" />
        <BigAmount value={formatTotal(spent)} style={base.hero} />
        <Button
          kind="glass"
          label="Set a monthly budget"
          onPress={onPress}
          style={base.heroButton}
        />
      </Card>
    );
  }
  const a = dailyAllowance(budget);
  const over = a.left < 0;
  const status: {text: string; color: ColorName; icon: boolean} = over
    ? {text: 'Budget used up', color: 'danger', icon: false}
    : a.onPace
    ? {text: 'On pace', color: 'received', icon: true}
    : {text: 'Spending fast', color: 'warning', icon: false};
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Changes the monthly budget"
      onPress={onPress}>
      <Card>
        <CardHeader
          title={over ? 'Over budget' : 'You can spend'}
          right={
            <Txt size={14} color="mid">
              {a.days} {a.days === 1 ? 'day' : 'days'} left
            </Txt>
          }
        />
        <BigAmount
          value={formatTotal(over ? -a.left : a.perDay)}
          after={over ? 'over' : 'a day'}
          style={base.hero}
        />
        <View style={base.pace}>
          <Bar
            ratio={budget.ratio}
            height={8}
            color={over ? colors.dangerBar : colors.ink}
          />
          {/* Where the month is today. */}
          <View
            style={[
              base.mark,
              {left: `${a.passed * 100}%`, backgroundColor: colors.receivedBar},
            ]}
          />
        </View>
        <View style={base.today}>
          <Txt
            size={12}
            color="soft"
            maxFontSizeMultiplier={1.15}
            style={[
              base.todayText,
              // Kept inside the card on the first and last days.
              {left: `${Math.min(0.92, Math.max(0.08, a.passed)) * 100}%`},
            ]}>
            Today
          </Txt>
        </View>
        <View style={base.between}>
          <Txt size={14} color="mid" style={base.shrink}>
            {over
              ? `${formatTotal(budget.spent)} of ${formatTotal(budget.limit)}`
              : `${formatTotal(a.left)} left of ${formatTotal(budget.limit)}`}
          </Txt>
          <View style={base.status}>
            {status.icon ? (
              <Icon name="check" size={15} color={status.color} />
            ) : null}
            <Txt size={14} weight={600} color={status.color}>
              {status.text}
            </Txt>
          </View>
        </View>
      </Card>
    </Pressable>
  );
};

/** Six months of money out and in. Tap a month to read its amounts. */
const Trend: React.FC<{trend: MonthTotal[]}> = ({trend}) => {
  const styles = useThemedStyles(makeStyles);
  const colors = useTheme();
  const [picked, setPicked] = useState<number | null>(null);
  const index = picked ?? trend.length - 1;
  const shown = trend[index];
  const max = Math.max(1, ...trend.map(m => Math.max(m.spent, m.received)));
  const barHeight = (v: number) =>
    v ? Math.max(3, Math.round((v / max) * CHART_HEIGHT)) : 0;
  return (
    <Card>
      <CardHeader
        title="Last 6 months"
        right={
          <Txt size={14} color="mid">
            {shown?.label}
          </Txt>
        }
      />
      <View style={styles.legend}>
        {(
          [
            ['Expense', colors.expenseBar, shown?.spent],
            ['Income', colors.receivedBar, shown?.received],
          ] as const
        ).map(([name, color, value]) => (
          <View key={name} style={styles.legendItem}>
            <View style={[styles.swatch, {backgroundColor: color}]} />
            <Txt size={13} color="mid">
              {name}
            </Txt>
            <Txt size={13} weight={700}>
              {formatTotal(value ?? 0)}
            </Txt>
          </View>
        ))}
      </View>
      <View style={styles.chart}>
        {trend.map((m, i) => (
          <Pressable
            key={`${m.year}-${m.month}`}
            accessibilityRole="button"
            accessibilityState={{selected: i === index}}
            accessibilityLabel={`${m.label}: expense ${formatTotal(
              m.spent,
            )}, income ${formatTotal(m.received)}`}
            onPress={() => setPicked(i)}
            style={styles.month}>
            <View style={styles.bars}>
              <View
                style={[
                  styles.bar,
                  {
                    height: barHeight(m.spent),
                    backgroundColor: colors.expenseBar,
                  },
                ]}
              />
              <View
                style={[
                  styles.bar,
                  {
                    height: barHeight(m.received),
                    backgroundColor: colors.receivedBar,
                  },
                ]}
              />
            </View>
            <Txt
              size={12}
              weight={i === index ? 700 : 500}
              color={i === index ? 'ink' : 'soft'}>
              {m.label}
            </Txt>
          </Pressable>
        ))}
      </View>
    </Card>
  );
};

export const InsightsView: React.FC<InsightsViewProps> = ({
  transactions,
  budgets,
  accounts,
  trend,
  shares,
  recurring,
  foreign,
  onSetBudget,
  onPressItem,
  onShowOnly,
}) => {
  const styles = useThemedStyles(makeStyles);
  const colors = useTheme();
  const [editing, setEditing] = useState(false);
  /** Kept while the panel closes. */
  const [key, setKey] = useState(ALL_SPENDING);
  const [text, setText] = useState('');
  const [choosing, setChoosing] = useState(false);
  const [viewing, setViewing] = useState(false);
  /** The category being looked into. Kept while its panel closes. */
  const [category, setCategory] = useState('');

  const budgetOf = (k: string) => budgets.find(b => b.key === k);
  const open = (k: string) => {
    const limit = budgetOf(k)?.limit;
    setKey(k);
    setText(limit ? String(limit) : '');
    setChoosing(false);
    setViewing(false);
    setEditing(true);
  };
  const limit = parseAmountInput(text);
  const total = shares.reduce((sum, s) => sum + s.amount, 0);
  const spentOn = (k: string) =>
    k === ALL_SPENDING
      ? total
      : shares.find(s => s.category === k)?.amount ?? 0;
  // Categories with a budget stay on the list even before anything is spent on them.
  const categories = [
    ...shares,
    ...budgets
      .filter(
        b => b.key !== ALL_SPENDING && !shares.some(s => s.category === b.key),
      )
      .map(b => ({category: b.key, amount: 0, share: 0})),
  ];
  const unused = BUDGET_KEYS.filter(k => !budgetOf(k));

  const thisMonth = () => periodAt('Month', new Date());
  const inside = useMemo(
    () =>
      ofType(inPeriod(transactions, periodAt('Month', new Date())), 'Debit')
        .filter(t => t.category === category && isHomeCurrency(t))
        .sort((a, b) => b.amount - a.amount),
    [transactions, category],
  );
  const openCategory = (name: string) => {
    setCategory(name);
    setViewing(true);
  };

  const budgetBar = (b: BudgetProgress, height?: number) => (
    <Bar
      ratio={b.ratio}
      height={height}
      color={
        b.status === 'over'
          ? colors.dangerBar
          : b.status === 'warn'
          ? colors.warningBar
          : colors.receivedBar
      }
    />
  );

  const categoryRow = (s: CategoryShare, i: number) => {
    const b = budgetOf(s.category);
    return (
      <Row
        key={s.category}
        first={i === 0}
        lead={
          <Tile
            icon={CATEGORY_ICONS[s.category as TransactionCategory] ?? 'other'}
          />
        }
        title={s.category}
        sub={
          !b
            ? `${Math.round(s.share * 100)}% of spending`
            : b.status === 'over'
            ? overText(b)
            : `${Math.round(b.ratio * 100)}% of ${formatTotal(b.limit)}`
        }
        subColor={b ? BUDGET_COLORS[b.status] : 'soft'}
        right={
          <Txt size={16} weight={700}>
            {formatTotal(s.amount)}
          </Txt>
        }
        chevron
        onPress={() => openCategory(s.category)}
        hint="Shows the payments inside it">
        {b ? budgetBar(b) : null}
      </Row>
    );
  };
  const viewed = budgetOf(category);

  return (
    <>
      <TopBar
        title="Insights"
        detail={
          <Txt size={14} weight={600} color="mid">
            {MONTH_NAMES[new Date().getMonth()]}
          </Txt>
        }
      />
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}>
        <Hero
          budget={budgetOf(ALL_SPENDING)}
          spent={total}
          onPress={() => open(ALL_SPENDING)}
        />

        <Card list>
          <CardHeader
            title="Where it went"
            right={
              total ? (
                <Txt size={14} color="mid">
                  {formatTotal(total)} spent
                </Txt>
              ) : null
            }
          />
          {categories.length ? (
            categories.map(categoryRow)
          ) : (
            <Row first title="Nothing spent this month" />
          )}
          {unused.length ? (
            <View style={styles.more}>
              <Button
                kind="text"
                label="Add a budget"
                onPress={() => setChoosing(true)}
              />
            </View>
          ) : null}
        </Card>

        <Trend trend={trend} />

        <Card list>
          <CardHeader
            title="Accounts"
            right={
              accounts.length ? (
                <View style={[styles.columns, styles.columnHeads]}>
                  <Txt size={13} color="mid" style={styles.column}>
                    Income
                  </Txt>
                  <Txt size={13} color="mid" style={styles.column}>
                    Expense
                  </Txt>
                </View>
              ) : null
            }
          />
          {accounts.length ? (
            accounts.map((a, i) => (
              <Row
                key={a.account}
                first={i === 0}
                title={a.account.split(' ••')[0]}
                sub={a.account.match(/••.*/)?.[0]}
                chevron
                hint="Shows its transactions this month"
                onPress={() =>
                  onShowOnly({account: a.account, range: thisMonth()})
                }
                right={
                  <View style={styles.columns}>
                    <Txt weight={700} color="received" style={styles.column}>
                      {a.received ? signed(formatTotal(a.received), false) : ''}
                    </Txt>
                    <Txt weight={700} style={styles.column}>
                      {a.spent ? signed(formatTotal(a.spent), true) : ''}
                    </Txt>
                  </View>
                }
              />
            ))
          ) : (
            <Row first title="Nothing this month" />
          )}
        </Card>

        {foreign.length ? (
          <Card list>
            <CardHeader
              title="Other currencies"
              right={
                <Txt size={13} color="mid">
                  Not in your totals
                </Txt>
              }
            />
            {foreign.map((f, i) => (
              <Row
                key={f.currency}
                first={i === 0}
                title={CURRENCY_NAMES[f.currency]}
                sub={`${f.count} ${
                  f.count === 1 ? 'transaction' : 'transactions'
                }`}
                chevron
                hint="Shows them"
                onPress={() =>
                  onShowOnly({currency: f.currency, range: thisMonth()})
                }
                right={
                  <View style={styles.stackRight}>
                    {f.spent ? (
                      <Txt weight={700}>
                        {signed(formatForeign(f.spent, f.currency), true)}
                      </Txt>
                    ) : null}
                    {f.received ? (
                      <Txt weight={700} color="received">
                        {signed(formatForeign(f.received, f.currency), false)}
                      </Txt>
                    ) : null}
                  </View>
                }
              />
            ))}
          </Card>
        ) : null}

        <Card list>
          <CardHeader title="Regular payments" />
          {recurring.length ? (
            recurring.map((r, i) => (
              <Row
                key={`${currencyCode(r.currency)} ${r.merchant}`}
                first={i === 0}
                title={r.merchant}
                sub={`${r.cadence}, next about ${shortDate(r.next)}`}
                chevron
                hint="Shows the earlier ones"
                onPress={() => onShowOnly({search: r.merchant})}
                right={
                  <Txt size={16} weight={700}>
                    {moneyOf(r)}
                  </Txt>
                }
              />
            ))
          ) : (
            <Row first title="None yet" />
          )}
        </Card>
      </ScrollView>

      <Sheet
        visible={viewing}
        title={category}
        onClose={() => setViewing(false)}>
        <Card>
          <View style={styles.categoryTop}>
            <View style={base.shrink}>
              <Txt size={13} color="soft">
                {MONTH_NAMES[new Date().getMonth()]}
              </Txt>
              <Txt
                size={28}
                weight={800}
                numberOfLines={1}
                adjustsFontSizeToFit
                maxFontSizeMultiplier={1.15}
                style={styles.categoryTotal}>
                Rs {formatTotal(spentOn(category))}
              </Txt>
            </View>
            <Button
              kind="glass"
              label={viewed ? 'Change budget' : 'Set a budget'}
              onPress={() => open(category)}
              style={styles.categoryButton}
            />
          </View>
          {viewed ? (
            <View style={styles.categoryBudget}>
              {budgetBar(viewed, 8)}
              <Txt size={13} weight={600} color={BUDGET_COLORS[viewed.status]}>
                {viewed.status === 'over'
                  ? overText(viewed)
                  : `${formatTotal(
                      viewed.limit - viewed.spent,
                    )} left of ${formatTotal(viewed.limit)}`}
              </Txt>
            </View>
          ) : null}
        </Card>
        <Card list>
          <CardHeader
            title={inside.length > 1 ? 'Biggest first' : 'This month'}
          />
          {inside.length ? (
            inside.slice(0, BIGGEST).map((t, i) => (
              <TransactionRow
                key={t.id}
                transaction={t}
                detail={[dayLabel(t.date), shortAccount(t)]
                  .filter(Boolean)
                  .join(', ')}
                first={i === 0}
                onPress={txn => {
                  setViewing(false);
                  onPressItem(txn);
                }}
              />
            ))
          ) : (
            <Row first title="Nothing spent this month" />
          )}
        </Card>
        {inside.length > BIGGEST ? (
          <Button
            label={`See all ${inside.length}`}
            onPress={() => {
              setViewing(false);
              onShowOnly({
                type: 'Debit',
                category,
                currency: HOME_CURRENCY,
                range: thisMonth(),
              });
            }}
          />
        ) : null}
      </Sheet>
      <Sheet
        visible={choosing}
        title="Add a budget"
        onClose={() => setChoosing(false)}>
        <Choices
          options={unused.map(k => ({key: k, label: k}))}
          onPick={open}
        />
      </Sheet>
      <Sheet
        visible={editing}
        title={key === ALL_SPENDING ? 'Monthly budget' : `${key} budget`}
        onClose={() => setEditing(false)}>
        <Card style={styles.budget}>
          <AmountInput
            autoFocus
            value={text}
            onChange={setText}
            label="Monthly limit"
          />
          <Txt size={14} color="mid">
            {formatTotal(spentOn(key))} spent this month
          </Txt>
        </Card>
        <Txt size={14} weight={400} color="mid" style={styles.center}>
          You get a warning at 80%.
        </Txt>
        <Button
          label="Save"
          disabled={limit === null}
          onPress={() => {
            if (limit !== null) {
              onSetBudget(key, limit);
            }
            setEditing(false);
          }}
        />
        {budgetOf(key) ? (
          <Button
            kind="danger"
            label="Remove budget"
            onPress={() => {
              onSetBudget(key, 0);
              setEditing(false);
            }}
          />
        ) : null}
      </Sheet>
    </>
  );
};

const base = StyleSheet.create({
  track: {overflow: 'hidden'},
  hero: {marginTop: 8},
  heroButton: {marginTop: 12},
  pace: {height: 16, justifyContent: 'center', marginTop: 12},
  mark: {position: 'absolute', top: 0, width: 2, height: 16, borderRadius: 1},
  today: {height: 16},
  todayText: {
    position: 'absolute',
    width: 56,
    marginLeft: -28,
    textAlign: 'center',
  },
  between: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 4,
  },
  shrink: {flexShrink: 1},
  status: {flexDirection: 'row', alignItems: 'center', gap: 4},
});

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    container: {
      paddingHorizontal: SPACE.side,
      paddingBottom: SPACE.side,
      gap: SPACE.gap,
    },
    more: {borderTopWidth: 1, borderTopColor: c.line, paddingTop: 4},
    legend: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      columnGap: 16,
      marginTop: 4,
      marginBottom: 12,
    },
    legendItem: {flexDirection: 'row', alignItems: 'center', gap: 6},
    swatch: {width: 8, height: 8, borderRadius: 3},
    chart: {flexDirection: 'row'},
    month: {flex: 1, alignItems: 'center', gap: 8},
    bars: {
      alignSelf: 'stretch',
      height: CHART_HEIGHT + 8,
      flexDirection: 'row',
      alignItems: 'flex-end',
      justifyContent: 'center',
      gap: 2,
      borderBottomWidth: 1,
      borderBottomColor: c.line,
    },
    bar: {width: 12, borderTopLeftRadius: 4, borderTopRightRadius: 4},
    columns: {flexDirection: 'row'},
    stackRight: {alignItems: 'flex-end', gap: 2},
    // Lines the headings up with the amounts, which have an arrow after them.
    columnHeads: {marginRight: 16},
    categoryTop: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
    },
    categoryTotal: {letterSpacing: -0.9},
    categoryButton: {paddingHorizontal: 14},
    categoryBudget: {marginTop: 14, gap: 8},
    column: {width: 80, textAlign: 'right'},
    budget: {alignItems: 'center', paddingVertical: 22, gap: 8},
    center: {textAlign: 'center'},
  });
