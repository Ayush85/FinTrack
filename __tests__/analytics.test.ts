import {
  categoryShares,
  detectRecurring,
  monthlyTrend,
  toCsv,
} from '../src/services/analytics';
import {Transaction} from '../src/types';

const t = (
  date: Date,
  amount: number,
  over: Partial<Transaction> = {},
): Transaction => ({
  id: `${date.getTime()}-${amount}`,
  type: 'Debit',
  amount,
  category: 'Payment',
  message: '',
  address: 'NABIL',
  platform: 'Nabil',
  date,
  merchant: 'Netflix',
  account: 'Nabil Bank',
  ...over,
});
const now = new Date(2026, 11, 20);

describe('charts data', () => {
  it('totals the last months', () => {
    const rows = monthlyTrend(
      [
        t(new Date(2026, 11, 2), 100),
        t(new Date(2026, 10, 2), 50),
        t(new Date(2026, 10, 3), 70, {type: 'Credit'}),
      ],
      3,
      now,
    );
    expect(rows.map(r => [r.label, r.spent, r.received])).toEqual([
      ['Oct', 0, 0],
      ['Nov', 50, 70],
      ['Dec', 100, 0],
    ]);
  });

  it('splits this month by category', () => {
    const shares = categoryShares(
      [
        t(new Date(2026, 11, 2), 300),
        t(new Date(2026, 11, 3), 100, {category: 'Withdrawal'}),
      ],
      now,
    );
    expect(shares).toEqual([
      {category: 'Payment', amount: 300, share: 0.75},
      {category: 'Withdrawal', amount: 100, share: 0.25},
    ]);
  });
});

describe('recurring', () => {
  it('finds a monthly subscription and its next date', () => {
    const txns = [
      t(new Date(2026, 8, 5), 1199),
      t(new Date(2026, 9, 5), 1199),
      t(new Date(2026, 10, 4), 1250),
      t(new Date(2026, 11, 5), 1199),
      t(new Date(2026, 11, 9), 40, {merchant: 'Tea'}),
    ];
    const [r, ...rest] = detectRecurring(txns);
    expect(rest).toEqual([]);
    expect(r).toMatchObject({
      merchant: 'Netflix',
      cadence: 'Monthly',
      count: 4,
      amount: 1199,
    });
    expect(r.next.getMonth()).toBe(0);
  });

  it('ignores irregular spending', () => {
    const txns = [2, 9, 30, 31].map(d =>
      t(new Date(2026, 11, d), 500, {merchant: 'Daraz'}),
    );
    expect(detectRecurring(txns)).toEqual([]);
  });
});

describe('csv', () => {
  it('quotes and defuses formulas', () => {
    const csv = toCsv([
      t(new Date(2026, 11, 2), 10, {note: '=1+1, "x"', merchant: 'A'}),
    ]);
    expect(csv.split('\r\n')).toEqual([
      'Date,Type,Amount,Currency,Category,Merchant,Account,Note',
      `2/12/2026,Debit,10.00,NPR,Payment,A,Nabil Bank,"'=1+1, ""x"""`,
    ]);
  });
});
