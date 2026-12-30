import {Transaction, ExpenseAnalysis, DateFilter, DateRange} from '../types';
import {
  CURRENCY_NAMES,
  currencyCode,
  formatForeign,
  isHomeCurrency,
} from './currency';

export * from './currency';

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

  for (const txn of transactions.filter(isHomeCurrency)) {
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

const WHOLE_FORMAT = new Intl.NumberFormat('en-IN', {maximumFractionDigits: 0});

/** As shown on screen: whole amounts without decimals, others with two. 1,23,456 or 99.50 */
export const formatMoney = (amount: number): string =>
  Number.isInteger(amount) ? WHOLE_FORMAT.format(amount) : formatAmount(amount);

/** An amount in its own currency: 1,250 for Nepali rupees, $12.99 or ₹500 for others. */
export const moneyOf = (t: Pick<Transaction, 'amount' | 'currency'>): string =>
  t.currency ? formatForeign(t.amount, t.currency) : formatMoney(t.amount);

/** Marks money out with a minus and money in with a plus. */
export const signed = (text: string, out: boolean): string =>
  `${out ? '−' : '+'}${text}`;

/** Totals and other sums, rounded to whole rupees. */
export const formatTotal = (amount: number): string =>
  WHOLE_FORMAT.format(Number.isFinite(amount) ? Math.round(amount) : 0);

/** An amount while it is being typed: grouped, with the decimals exactly as typed. */
export const formatTyped = (text: string): string => {
  const [whole, decimals] = text.split('.');
  const grouped = WHOLE_FORMAT.format(Number(whole || '0'));
  return decimals === undefined ? grouped : `${grouped}.${decimals}`;
};

/** The amount after a press on the number pad. Keeps it to 9 digits and 2 decimals. */
export const typeKey = (text: string, key: string): string => {
  if (key === 'del') {
    return text.slice(0, -1);
  }
  if (key === '.') {
    return text.includes('.') ? text : `${text || '0'}.`;
  }
  const [whole, decimals] = text.split('.');
  if (decimals === undefined ? whole.length >= 9 : decimals.length >= 2) {
    return text;
  }
  return text === '0' ? key : text + key;
};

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
 * Case-insensitive search over the text, sender, merchant, account, category, note and amount.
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
    txn.merchant ?? '',
    txn.account ?? '',
    String(txn.amount),
    formatAmount(txn.amount),
    currencyCode(txn.currency),
    txn.currency ? CURRENCY_NAMES[txn.currency] : '',
    txn.currency ? formatForeign(txn.amount, txn.currency) : '',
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
