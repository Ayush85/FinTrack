import {Transaction} from '../types';

/**
 * Money in currencies other than Nepali rupees. The app's totals, budgets and charts are in
 * Nepali rupees only; anything else is shown in its own currency and never added to them.
 */

/** Code and name of every other currency the SMS parser reads. */
export const CURRENCY_NAMES = {
  INR: 'Indian rupees',
  USD: 'US dollars',
  EUR: 'Euros',
  GBP: 'British pounds',
  AED: 'UAE dirhams',
  AUD: 'Australian dollars',
  CAD: 'Canadian dollars',
  CHF: 'Swiss francs',
  CNY: 'Chinese yuan',
  HKD: 'Hong Kong dollars',
  JPY: 'Japanese yen',
  KRW: 'Korean won',
  MYR: 'Malaysian ringgit',
  QAR: 'Qatari riyals',
  SAR: 'Saudi riyals',
  SGD: 'Singapore dollars',
  THB: 'Thai baht',
} as const;

export type ForeignCurrency = keyof typeof CURRENCY_NAMES;

/** The app's own currency, as written in exports and used as a filter. */
export const HOME_CURRENCY = 'NPR';

/** Only signs that mean one currency. The rest show their code, e.g. "SGD 12.50". */
const SIGNS: Partial<Record<ForeignCurrency, string>> = {
  INR: '₹',
  USD: '$',
  EUR: '€',
  GBP: '£',
};

/** True when the amount is in Nepali rupees, so it may be added to a total. */
export const isHomeCurrency = (t: Pick<Transaction, 'currency'>): boolean =>
  !t.currency;

export const currencyCode = (currency?: ForeignCurrency): string =>
  currency ?? HOME_CURRENCY;

/** What stands before an amount: "Rs", "$" or "SGD". */
export const currencySign = (currency?: ForeignCurrency): string =>
  currency ? SIGNS[currency] ?? currency : 'Rs';

const formats = (locale: string) => [
  new Intl.NumberFormat(locale, {maximumFractionDigits: 0}),
  new Intl.NumberFormat(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }),
];
/** Lakh grouping (1,23,456) for rupees, thousands (123,456) for the others. */
const LAKHS = formats('en-IN');
const THOUSANDS = formats('en-US');

const plain = (amount: number, currency: ForeignCurrency): string => {
  const rounded = Math.round(amount * 100) / 100;
  const [whole, decimals] = currency === 'INR' ? LAKHS : THOUSANDS;
  return (Number.isInteger(rounded) ? whole : decimals).format(rounded);
};

/** "$12.99", "₹1,250" or "SGD 12.50". */
export const formatForeign = (
  amount: number,
  currency: ForeignCurrency,
): string => {
  const sign = SIGNS[currency];
  return `${sign ?? `${currency}\u00a0`}${plain(amount, currency)}`;
};

/** As a screen reader should say it: "12.99 US dollars". */
export const spokenForeign = (
  amount: number,
  currency: ForeignCurrency,
): string => `${plain(amount, currency)} ${CURRENCY_NAMES[currency]}`;

export interface CurrencyTotal {
  currency: ForeignCurrency;
  spent: number;
  received: number;
  count: number;
}

/** Money out and in for each other currency on its own, the most used first. */
export const foreignTotals = (transactions: Transaction[]): CurrencyTotal[] => {
  const byCurrency = new Map<ForeignCurrency, CurrencyTotal>();
  for (const t of transactions) {
    if (!t.currency) {
      continue;
    }
    const row = byCurrency.get(t.currency) ?? {
      currency: t.currency,
      spent: 0,
      received: 0,
      count: 0,
    };
    row[t.type === 'Credit' ? 'received' : 'spent'] += t.amount;
    row.count += 1;
    byCurrency.set(t.currency, row);
  }
  return [...byCurrency.values()].sort(
    (a, b) => b.count - a.count || a.currency.localeCompare(b.currency),
  );
};
