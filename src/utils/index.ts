import {Transaction, ExpenseAnalysis, DateFilter, DateRange} from '../types';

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

const startOfDay = (d: Date) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate());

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
      return (
        d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
      );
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

export const formatCurrency = (amount: number): string =>
  `NPR ${formatAmount(amount)}`;

/** True when the date falls in the range. Both ends are whole days and inclusive. */
export const isInDateRange = (date: Date | null, range: DateRange): boolean => {
  if (!range.from && !range.to) {
    return true;
  }
  if (!date) {
    return false;
  }
  const t = new Date(date).getTime();
  if (range.from && t < startOfDay(range.from).getTime()) {
    return false;
  }
  if (range.to) {
    const end = startOfDay(range.to);
    end.setDate(end.getDate() + 1);
    if (t >= end.getTime()) {
      return false;
    }
  }
  return true;
};

/**
 * Case-insensitive search over the text, sender, platform, category, note and amount.
 * Every word in the query must match somewhere.
 */
export const matchesSearch = (txn: Transaction, query: string): boolean => {
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return true;
  }
  const haystack = [
    txn.message,
    txn.address,
    txn.platform,
    txn.category,
    txn.type,
    txn.note ?? '',
    String(txn.amount),
    formatAmount(txn.amount),
  ]
    .join(' ')
    .toLowerCase();
  return words.every(w => haystack.includes(w));
};

/** Parses a typed amount such as "1,250.50". Returns null unless it is a positive number. */
export const parseAmountInput = (text: string): number | null => {
  const cleaned = text.replace(/[,\s]/g, '');
  if (!/^\d+(\.\d{0,2})?$/.test(cleaned)) {
    return null;
  }
  const n = parseFloat(cleaned);
  return n > 0 ? Math.round(n * 100) / 100 : null;
};
