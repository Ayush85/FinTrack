import {
  categoryShares,
  detectRecurring,
  exportRows,
  monthlyTrend,
} from '../src/services/analytics';
import {
  ALL_SPENDING,
  accountSummaries,
  budgetProgress,
} from '../src/services/insights';
import {dayBars, groupByDay, totalsOf} from '../src/services/period';
import {
  EMPTY_USER_DATA,
  applyUserData,
  editSms,
} from '../src/services/userData';
import {Transaction} from '../src/types';
import {
  analyzeTransactions,
  foreignTotals,
  formatForeign,
  matchesSearch,
  moneyOf,
} from '../src/utils';

const NOW = new Date(2026, 11, 24, 18);
let n = 0;
const txn = (over: Partial<Transaction>): Transaction => ({
  id: `t${n++}`,
  type: 'Debit',
  amount: 100,
  category: 'Payment',
  message: '',
  address: 'BANK',
  platform: '',
  account: 'Bank',
  merchant: 'Shop',
  date: new Date(2026, 11, 24, 12),
  ...over,
});
const mixed = [
  txn({amount: 100}),
  txn({amount: 12.99, currency: 'USD'}),
  txn({amount: 500, currency: 'INR'}),
  txn({amount: 0.01, currency: 'USD'}),
  txn({amount: 700, currency: 'INR', type: 'Credit'}),
  txn({amount: 40, type: 'Credit'}),
];

test('every rupee total leaves other currencies out', () => {
  expect(totalsOf(mixed)).toEqual({spent: 100, received: 40});
  expect(analyzeTransactions(mixed, NOW).month).toEqual({
    spent: 100,
    credited: 40,
  });
  expect(dayBars(mixed, NOW, NOW)[23]).toMatchObject({
    spent: 100,
    received: 40,
  });
  expect(groupByDay(mixed)[0]).toMatchObject({
    spent: 100,
    received: 40,
    counted: 2,
  });
  expect(groupByDay(mixed)[0].items).toHaveLength(6);
  expect(monthlyTrend(mixed, 1, NOW)[0]).toMatchObject({
    spent: 100,
    received: 40,
  });
  expect(categoryShares(mixed, NOW)).toEqual([
    {category: 'Payment', amount: 100, share: 1},
  ]);
  expect(budgetProgress(mixed, {[ALL_SPENDING]: 1000}, NOW)[0].spent).toBe(100);
  expect(accountSummaries(mixed, NOW)).toEqual([
    {account: 'Bank', spent: 100, received: 40, count: 2},
  ]);
});

test('each other currency has its own total', () => {
  expect(foreignTotals(mixed)).toEqual([
    {currency: 'INR', spent: 500, received: 700, count: 2},
    {currency: 'USD', spent: 13, received: 0, count: 2},
  ]);
});

test('payments that repeat are kept apart by currency', () => {
  const monthly = (over: Partial<Transaction>) =>
    [9, 10, 11].map(m => txn({...over, date: new Date(2026, m, 5)}));
  const found = detectRecurring([
    ...monthly({amount: 100}),
    ...monthly({amount: 100, currency: 'USD'}),
  ]);
  expect(found.map(r => r.currency)).toEqual([undefined, 'USD']);
});

test('shows and exports the currency', () => {
  expect(moneyOf({amount: 1250})).toBe('1,250');
  expect(formatForeign(12.99, 'USD')).toBe('$12.99');
  expect(formatForeign(123456, 'INR')).toBe('₹1,23,456');
  expect(formatForeign(123456, 'USD')).toBe('$123,456');
  expect(formatForeign(4.5, 'SGD')).toBe('SGD\u00a04.50');
  expect(exportRows(mixed.slice(0, 2)).map(r => r.slice(2, 4))).toEqual([
    ['100.00', 'NPR'],
    ['12.99', 'USD'],
  ]);
  expect(matchesSearch(mixed[1], 'usd 12.99')).toBe(true);
  expect(matchesSearch(mixed[0], 'usd')).toBe(false);
});

test('an edit keeps the currency', () => {
  const data = editSms(EMPTY_USER_DATA, mixed[1], {amount: 15});
  expect(applyUserData([mixed[1]], data)[0]).toMatchObject({
    amount: 15,
    currency: 'USD',
    edited: true,
  });
});
