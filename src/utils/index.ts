import {Transaction, ExpenseAnalysis, DateFilter} from '../types';

/** Money leaving the account: debits and mobile recharges. */
export const isOutflow = (txn: Transaction): boolean =>
  txn.type === 'Debit' || txn.type === 'Recharge';

/** Formats a date as D/M/YYYY. */
export const formatDate = (date: Date | null): string => {
  if (!date) {
    return 'N/A';
  }
  const d = new Date(date);
  return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
};

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

/**
 * True when the date is in the period. "Week" means today and the 6 days before it.
 */
export const isDateInFilterRange = (
  date: Date | null,
  filter: DateFilter,
  now: Date = new Date(),
): boolean => {
  if (filter === 'All') {
    return true;
  }
  if (!date) {
    return false;
  }
  const d = new Date(date);
  if (d > now) {
    return false;
  }
  switch (filter) {
    case 'Today':
      return d.toDateString() === now.toDateString();
    case 'Week': {
      const weekStart = startOfDay(now);
      weekStart.setDate(weekStart.getDate() - 6);
      return d >= weekStart;
    }
    case 'Month':
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    default:
      return true;
  }
};

/** Totals money out and money in for today, this week and this month. */
export const analyzeTransactions = (
  transactions: Transaction[],
  now: Date = new Date(),
): ExpenseAnalysis => {
  const analysis: ExpenseAnalysis = {
    today: {spent: 0, credited: 0},
    week: {spent: 0, credited: 0},
    month: {spent: 0, credited: 0},
  };
  const periods: Array<[keyof ExpenseAnalysis, DateFilter]> = [
    ['today', 'Today'],
    ['week', 'Week'],
    ['month', 'Month'],
  ];

  for (const txn of transactions) {
    const key = isOutflow(txn) ? 'spent' : 'credited';
    for (const [name, filter] of periods) {
      if (isDateInFilterRange(txn.date, filter, now)) {
        analysis[name][key] += txn.amount;
      }
    }
  }
  return analysis;
};

const NUMBER_FORMAT = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Formats an amount with grouping and two decimals, e.g. 1,23,456.00 */
export const formatAmount = (amount: number): string =>
  NUMBER_FORMAT.format(Number.isFinite(amount) ? amount : 0);

export const formatCurrency = (amount: number): string => `NPR ${formatAmount(amount)}`;
