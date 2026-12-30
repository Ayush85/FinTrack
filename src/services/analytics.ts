import {Transaction} from '../types';
import {
  ForeignCurrency,
  currencyCode,
  formatDate,
  isHomeCurrency,
  isOutflow,
} from '../utils';

const DAY = 24 * 60 * 60 * 1000;
const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export interface MonthTotal {
  /** e.g. "Dec" */
  label: string;
  year: number;
  month: number;
  spent: number;
  received: number;
}

/** Money out and in for each of the last `months` months, oldest first. */
export const monthlyTrend = (
  transactions: Transaction[],
  months = 6,
  now: Date = new Date(),
): MonthTotal[] => {
  const rows: MonthTotal[] = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    rows.push({
      label: MONTHS[d.getMonth()],
      year: d.getFullYear(),
      month: d.getMonth(),
      spent: 0,
      received: 0,
    });
  }
  for (const t of transactions.filter(isHomeCurrency)) {
    const d = new Date(t.date);
    const row = rows.find(
      r => r.year === d.getFullYear() && r.month === d.getMonth(),
    );
    if (row) {
      if (isOutflow(t)) {
        row.spent += t.amount;
      } else {
        row.received += t.amount;
      }
    }
  }
  return rows;
};

export interface CategoryShare {
  category: string;
  amount: number;
  share: number;
}

/** How this month's spending splits by category, largest first. */
export const categoryShares = (
  transactions: Transaction[],
  now: Date = new Date(),
): CategoryShare[] => {
  const totals = new Map<string, number>();
  let all = 0;
  for (const t of transactions.filter(isHomeCurrency)) {
    const d = new Date(t.date);
    if (
      isOutflow(t) &&
      d.getMonth() === now.getMonth() &&
      d.getFullYear() === now.getFullYear()
    ) {
      totals.set(t.category, (totals.get(t.category) ?? 0) + t.amount);
      all += t.amount;
    }
  }
  return [...totals.entries()]
    .map(([category, amount]) => ({
      category,
      amount,
      share: all ? amount / all : 0,
    }))
    .sort((a, b) => b.amount - a.amount);
};

export interface Recurring {
  merchant: string;
  /** Median amount. */
  amount: number;
  /** Unset for Nepali rupees. */
  currency?: ForeignCurrency;
  cadence: 'Weekly' | 'Monthly' | 'Yearly';
  count: number;
  last: Date;
  next: Date;
}

const CADENCES: Array<{
  name: Recurring['cadence'];
  days: number;
  tolerance: number;
}> = [
  {name: 'Weekly', days: 7, tolerance: 2},
  {name: 'Monthly', days: 30, tolerance: 5},
  {name: 'Yearly', days: 365, tolerance: 20},
];

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/**
 * Spending that repeats: the same merchant and currency, a similar amount (within 15% of the median),
 * at a steady weekly, monthly or yearly gap. Needs 3 payments (2 for yearly).
 */
export const detectRecurring = (transactions: Transaction[]): Recurring[] => {
  const byMerchant = new Map<string, Transaction[]>();
  for (const t of transactions) {
    const name = (t.merchant || t.account || t.address).trim().toLowerCase();
    // One merchant paid in two currencies is two payments: their amounts can't be compared.
    const key = `${currencyCode(t.currency)} ${name}`;
    if (isOutflow(t) && name) {
      byMerchant.set(key, [...(byMerchant.get(key) ?? []), t]);
    }
  }
  const out: Recurring[] = [];
  for (const list of byMerchant.values()) {
    const amount = median(list.map(t => t.amount));
    const similar = list
      .filter(t => Math.abs(t.amount - amount) <= amount * 0.15)
      .sort((a, b) => a.date.getTime() - b.date.getTime());
    if (similar.length < 2) {
      continue;
    }
    const gaps = similar
      .slice(1)
      .map((t, i) => (t.date.getTime() - similar[i].date.getTime()) / DAY);
    const gap = median(gaps);
    const cadence = CADENCES.find(
      c =>
        Math.abs(gap - c.days) <= c.tolerance &&
        gaps.every(g => Math.abs(g - c.days) <= c.tolerance * 2) &&
        similar.length >= (c.name === 'Yearly' ? 2 : 3),
    );
    if (!cadence) {
      continue;
    }
    const last = similar[similar.length - 1].date;
    out.push({
      merchant:
        similar[similar.length - 1].merchant ||
        similar[0].account ||
        similar[0].address,
      amount: Math.round(median(similar.map(t => t.amount)) * 100) / 100,
      currency: similar[0].currency,
      cadence: cadence.name,
      count: similar.length,
      last,
      next: new Date(last.getTime() + Math.round(gap) * DAY),
    });
  }
  return out.sort((a, b) => a.next.getTime() - b.next.getTime());
};

const csvCell = (v: string | number) => {
  const s = String(v);
  // Quote when needed; a leading = + - @ is escaped so spreadsheets don't run it as a formula.
  const safe = /^[=+\-@]/.test(s) && typeof v === 'string' ? `'${s}` : s;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

export const EXPORT_HEADER = [
  'Date',
  'Type',
  'Amount',
  'Currency',
  'Category',
  'Merchant',
  'Account',
  'Note',
];

export const exportRows = (transactions: Transaction[]): string[][] =>
  transactions.map(t => [
    formatDate(t.date),
    t.type,
    t.amount.toFixed(2),
    currencyCode(t.currency),
    t.category,
    t.merchant ?? '',
    t.account ?? '',
    t.note ?? '',
  ]);

/** CSV with a header row. SMS text is left out on purpose. */
export const toCsv = (transactions: Transaction[]): string =>
  [EXPORT_HEADER, ...exportRows(transactions)]
    .map(r => r.map(csvCell).join(','))
    .join('\r\n');
