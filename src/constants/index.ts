import {DateFilter, TypeFilter} from '../types';

export const DATE_FILTERS: DateFilter[] = ['All', 'Today', 'Week', 'Month'];
export const TYPE_FILTERS: TypeFilter[] = ['All', 'Debit', 'Credit'];

export const TRANSACTION_CATEGORIES = {
  WALLET_LOAD: 'Wallet Load',
  MOBILE_RECHARGE: 'Mobile Recharge',
  DEPOSIT: 'Deposit',
  WITHDRAWAL: 'Withdrawal',
  FUND_TRANSFER: 'Fund Transfer',
  PAYMENT: 'Payment',
  OTHER: 'Other',
} as const;

export type TransactionCategory =
  (typeof TRANSACTION_CATEGORIES)[keyof typeof TRANSACTION_CATEGORIES];

export const TRANSACTION_TYPES = {
  CREDIT: 'Credit',
  DEBIT: 'Debit',
  RECHARGE: 'Recharge',
} as const;

export type TransactionType =
  (typeof TRANSACTION_TYPES)[keyof typeof TRANSACTION_TYPES];

/** How far back to read SMS. Keeps refreshes fast on phones with large inboxes. */
export const SMS_LOOKBACK_DAYS = 400;
/** Upper bound on messages read per refresh. */
export const SMS_READ_LIMIT = 10000;

export const COLORS = {
  GRADIENT: {
    START: '#8C8CFF',
    END: '#D89DFF',
  },
  TRANSACTION: {
    DEBIT: '#e53935',
    CREDIT: '#43a047',
  },
  BACKGROUND: {
    CARD: 'rgba(255, 255, 255, 0.9)',
    HEADER: 'rgba(255, 255, 255, 0.3)',
    ACTIVE_FILTER: 'rgba(140, 78, 226, 0.12)',
    TAB: 'rgba(221, 221, 221, 0.8)',
    ACTIVE_TAB: 'rgba(98, 0, 238, 0.8)',
  },
  TEXT: {
    PRIMARY: '#000',
    SECONDARY: '#333',
    DISABLED: '#666',
    LIGHT: '#888',
    WHITE: '#fff',
  },
} as const;
