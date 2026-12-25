import {TransactionCategory, TransactionType} from '../constants';
import {IconName} from './ui/Icon';

/** What the add screen and the edit panel share. */

export interface TransactionFormValues {
  type: TransactionType;
  amount: number;
  category: TransactionCategory;
  note: string;
  date: Date;
  merchant: string;
  account: string;
}

export type Side = 'Spent' | 'Received';
export const SIDES: Array<{value: Side; label: string}> = [
  {value: 'Spent', label: 'Spent'},
  {value: 'Received', label: 'Received'},
];

export const CATEGORY_ICONS: Record<TransactionCategory, IconName> = {
  Payment: 'cart',
  'Mobile Recharge': 'phone',
  'Fund Transfer': 'swap',
  Withdrawal: 'cash',
  'Wallet Load': 'wallet',
  Deposit: 'deposit',
  Other: 'other',
};

/** Short names that fit under an icon. */
export const SHORT_NAMES: Record<TransactionCategory, string> = {
  Payment: 'Payment',
  'Mobile Recharge': 'Recharge',
  'Fund Transfer': 'Transfer',
  Withdrawal: 'Withdraw',
  'Wallet Load': 'Wallet',
  Deposit: 'Deposit',
  Other: 'Other',
};

/** Every category, the most used first. */
export const ALL_CATEGORIES = Object.keys(
  CATEGORY_ICONS,
) as TransactionCategory[];

/** The categories that make sense for each side, the usual one first. */
export const CATEGORIES_FOR: Record<Side, TransactionCategory[]> = {
  Spent: [
    'Payment',
    'Mobile Recharge',
    'Fund Transfer',
    'Withdrawal',
    'Wallet Load',
    'Other',
  ],
  Received: ['Deposit', 'Fund Transfer', 'Wallet Load', 'Other'],
};

/** Recharge is its own type, so spending on it is stored as before. */
export const typeFor = (
  side: Side,
  category: TransactionCategory,
): TransactionType =>
  side === 'Received'
    ? 'Credit'
    : category === 'Mobile Recharge'
    ? 'Recharge'
    : 'Debit';

/** Keeps the time of day when only the date changes. */
export const keepTime = (day: Date, time: Date) =>
  new Date(
    day.getFullYear(),
    day.getMonth(),
    day.getDate(),
    time.getHours(),
    time.getMinutes(),
  );
