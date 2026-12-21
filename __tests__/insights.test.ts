import {
  ALL_SPENDING,
  accountSummaries,
  budgetProgress,
} from '../src/services/insights';
import {Transaction} from '../src/types';

const now = new Date(2026, 11, 20);
const t = (amount: number, over: Partial<Transaction> = {}): Transaction => ({
  id: String(Math.random()),
  type: 'Debit',
  amount,
  category: 'Payment',
  message: '',
  address: 'NABIL',
  platform: 'Nabil',
  date: new Date(2026, 11, 10),
  account: 'Nabil Bank',
  ...over,
});

describe('budgets', () => {
  const txns = [
    t(700),
    t(150),
    t(300, {category: 'Fund Transfer'}),
    t(5000, {type: 'Credit', category: 'Deposit'}),
    t(999, {date: new Date(2026, 10, 10)}), // last month
  ];

  it('warns at 80% and flags over budget', () => {
    const p = budgetProgress(
      txns,
      {Payment: 1000, 'Fund Transfer': 250, [ALL_SPENDING]: 2000},
      now,
    );
    expect(p.map(b => [b.key, b.spent, b.status])).toEqual([
      [ALL_SPENDING, 1150, 'ok'],
      ['Fund Transfer', 300, 'over'],
      ['Payment', 850, 'warn'],
    ]);
  });

  it('skips empty budgets', () => {
    expect(budgetProgress(txns, {Payment: 0}, now)).toEqual([]);
  });
});

describe('accounts', () => {
  it('splits this month by account', () => {
    const rows = accountSummaries(
      [
        t(100),
        t(50, {account: 'Cash'}),
        t(400, {type: 'Credit', account: 'Cash'}),
      ],
      now,
    );
    expect(rows).toEqual([
      {account: 'Cash', spent: 50, received: 400, count: 2},
      {account: 'Nabil Bank', spent: 100, received: 0, count: 1},
    ]);
  });
});
