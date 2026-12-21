import {analyzeTransactions, formatAmount, isDateInFilterRange} from '../src/utils';
import {Transaction} from '../src/types';

const now = new Date(2026, 11, 21, 15, 0, 0); // 21 Dec 2026, 3 PM

const txn = (type: Transaction['type'], amount: number, date: Date): Transaction => ({
  id: `${type}-${amount}-${date.getTime()}`,
  type,
  amount,
  category: 'Other',
  message: '',
  address: 'BANK',
  platform: '',
  date,
});

describe('analyzeTransactions', () => {
  it('counts recharges as money spent, not received', () => {
    const a = analyzeTransactions([txn('Recharge', 100, now)], now);
    expect(a.today.spent).toBe(100);
    expect(a.today.credited).toBe(0);
  });

  it('totals today, week and month', () => {
    const a = analyzeTransactions(
      [
        txn('Debit', 10, now),
        txn('Credit', 50, new Date(2026, 11, 16, 9)), // 5 days ago
        txn('Debit', 7, new Date(2026, 11, 1)), // this month, not this week
        txn('Debit', 1000, new Date(2026, 10, 30)), // last month
      ],
      now,
    );
    expect(a.today).toEqual({spent: 10, credited: 0});
    expect(a.week).toEqual({spent: 10, credited: 50});
    expect(a.month).toEqual({spent: 17, credited: 50});
  });
});

describe('isDateInFilterRange', () => {
  it('includes the start of the 7-day window and excludes future dates', () => {
    expect(isDateInFilterRange(new Date(2026, 11, 15, 0, 1), 'Week', now)).toBe(true);
    expect(isDateInFilterRange(new Date(2026, 11, 14, 23, 59), 'Week', now)).toBe(false);
    expect(isDateInFilterRange(new Date(2026, 11, 22), 'Today', now)).toBe(false);
  });
});

describe('formatAmount', () => {
  it('groups digits and keeps two decimals', () => {
    expect(formatAmount(1234567.5)).toBe('12,34,567.50');
  });
});
