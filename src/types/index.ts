import {TransactionCategory, TransactionType} from '../constants';
import type {ForeignCurrency} from '../utils/currency';

export interface Transaction {
  /** Stable id built from sender, time and text, used as the list key. */
  id: string;
  type: TransactionType;
  amount: number;
  /** Set when the amount is not in Nepali rupees. Such amounts stay out of every rupee total. */
  currency?: ForeignCurrency;
  category: TransactionCategory;
  message: string;
  address: string;
  platform: string;
  date: Date;
  /** Where it came from. SMS transactions are rebuilt from the inbox on every refresh. */
  source?: 'sms' | 'manual';
  /** The user's own note. */
  note?: string;
  /** Readable merchant or counterparty, e.g. "Daraz". */
  merchant?: string;
  /** Bank or wallet account, e.g. "Nabil Bank ••1234", or "Cash". */
  account?: string;
  /** True when the user changed an SMS transaction. */
  edited?: boolean;
}

export interface DateRange {
  /** Start of the first day, inclusive. */
  from: Date | null;
  /** Any time on the last day, inclusive. */
  to: Date | null;
}

export interface ExpenseAnalysis {
  today: {spent: number; credited: number};
  week: {spent: number; credited: number};
  month: {spent: number; credited: number};
}

export type DateFilter = 'All' | 'Today' | 'Week' | 'Month';
export type TypeFilter = 'All' | 'Debit' | 'Credit';

export interface SMSMessage {
  body: string;
  address: string;
  /** Epoch milliseconds. */
  date?: number | string;
}
