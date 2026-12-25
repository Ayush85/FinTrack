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
