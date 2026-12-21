import {Transaction, SMSMessage} from '../types';
import {
  TRANSACTION_CATEGORIES,
  TRANSACTION_TYPES,
  TransactionCategory,
  TransactionType,
} from '../constants';

/**
 * Pure SMS-to-transaction parsing. No React Native imports, so it is easy to test.
 */

/** A full phone number (7+ digits). Short codes such as 1415 are kept. */
const PERSONAL_NUMBER = /^\+?\d[\d ()-]{6,}$/;
const OTP = /\botp\b|one[- ]time (?:password|pin|code)|verification code|security code/i;

const CURRENCY_AMOUNT = /(?:NPR|Rs\.?|INR|रु\.?)\s*([\d,]+(?:\.\d{1,2})?)/gi;
const BALANCE_CONTEXT = /(?:bal(?:ance)?|avl|available)\W*$/i;
const OTHER_AMOUNT_PATTERNS = [
  /Amount\s*[:]?\s*([\d,]+(?:\.\d{1,2})?)/i,
  /\bof\s*([\d,]+\.\d{2})/i,
];
const FALLBACK_AMOUNT = /([\d,]+\.\d{2})/;

type Label =
  | 'wallet_load'
  | 'fund_transfer'
  | 'bank_withdrawal'
  | 'bank_deposit'
  | 'prepaid_topup'
  | 'payment';

const CATEGORY_BY_LABEL: Record<Label, TransactionCategory> = {
  wallet_load: TRANSACTION_CATEGORIES.WALLET_LOAD,
  fund_transfer: TRANSACTION_CATEGORIES.FUND_TRANSFER,
  bank_withdrawal: TRANSACTION_CATEGORIES.WITHDRAWAL,
  bank_deposit: TRANSACTION_CATEGORIES.DEPOSIT,
  prepaid_topup: TRANSACTION_CATEGORIES.MOBILE_RECHARGE,
  payment: TRANSACTION_CATEGORIES.PAYMENT,
};

export const isPersonalNumber = (address: string): boolean =>
  PERSONAL_NUMBER.test(address.trim());

const toNumber = (raw: string): number | null => {
  const n = parseFloat(raw.replace(/,/g, ''));
  return Number.isFinite(n) && n > 0 ? n : null;
};

/**
 * Finds the transaction amount. Amounts that are part of a balance
 * ("Avl Bal NPR 5,000.00") are skipped.
 */
export const extractAmount = (text: string): number | null => {
  for (const m of text.matchAll(CURRENCY_AMOUNT)) {
    const before = text.slice(Math.max(0, (m.index ?? 0) - 20), m.index);
    if (BALANCE_CONTEXT.test(before)) {
      continue;
    }
    const n = toNumber(m[1]);
    if (n !== null) {
      return n;
    }
  }
  for (const p of OTHER_AMOUNT_PATTERNS) {
    const m = text.match(p);
    if (m) {
      const n = toNumber(m[1]);
      if (n !== null) {
        return n;
      }
    }
  }
  const fallback = text.match(FALLBACK_AMOUNT);
  return fallback ? toNumber(fallback[1]) : null;
};

export const detectPlatform = (body: string, address: string): string => {
  if (/esewa/i.test(body) || /esewa/i.test(address)) {
    return 'Esewa';
  }
  if (/khalti/i.test(body) || /khalti/i.test(address)) {
    return 'Khalti';
  }
  if (/NMB/i.test(address) || /\bnmb\b/i.test(body)) {
    return 'NMB';
  }
  if (/NABIL/i.test(address) || /nabil|nbank/i.test(body)) {
    return 'Nabil';
  }
  if (address === '1415' || /\bntc\b|nt prepaid|nepal telecom/i.test(body)) {
    return 'NT';
  }
  return '';
};

const detectLabel = (tl: string): Label | null => {
  if (/wallet load|load wallet|load for|loaded (?:to|in(?:to)?) (?:your )?wallet/.test(tl)) {
    return 'wallet_load';
  }
  if (/fund transfer|to a\/c/.test(tl)) {
    return 'fund_transfer';
  }
  if (/top ?-?up|prepaid|recharge/.test(tl)) {
    return 'prepaid_topup';
  }
  if (/withdrawn|atm wdl|cash wd|debited/.test(tl)) {
    return 'bank_withdrawal';
  }
  if (/deposited|credited/.test(tl)) {
    return 'bank_deposit';
  }
  if (/ecom pur|payment successful|payment to|paid to|purchase/.test(tl)) {
    return 'payment';
  }
  return null;
};

const detectType = (label: Label, tl: string): TransactionType => {
  if (label === 'prepaid_topup') {
    return TRANSACTION_TYPES.RECHARGE;
  }
  if (/debited|withdrawn|\bdr\b|paid to|payment to|purchase/.test(tl)) {
    return TRANSACTION_TYPES.DEBIT;
  }
  if (label === 'bank_deposit' || /credited|deposited|received|refund(?:ed)?\b|\bcr\b/.test(tl)) {
    return TRANSACTION_TYPES.CREDIT;
  }
  return TRANSACTION_TYPES.DEBIT;
};

const parseDate = (value: SMSMessage['date']): Date | null => {
  if (value === undefined || value === null || value === '') {
    return null;
  }
  const d = new Date(Number(value));
  return Number.isNaN(d.getTime()) ? null : d;
};

export const parseMessage = (msg: SMSMessage): Transaction | null => {
  const body = msg.body ?? '';
  const address = (msg.address ?? '').trim();
  if (!body || isPersonalNumber(address) || OTP.test(body)) {
    return null;
  }
  const date = parseDate(msg.date);
  if (!date) {
    return null;
  }

  const tl = body.toLowerCase();
  const platform = detectPlatform(body, address);
  const amount = extractAmount(body);
  if (amount === null) {
    return null;
  }

  let label = detectLabel(tl);
  if (!label && (platform === 'Esewa' || platform === 'Khalti')) {
    label = 'wallet_load';
  }
  if (!label) {
    return null;
  }

  return {
    id: `${address}|${date.getTime()}|${body.length}|${body.slice(0, 24)}`,
    type: detectType(label, tl),
    amount,
    category: CATEGORY_BY_LABEL[label],
    message: body,
    address,
    platform,
    date,
  };
};

export const parseTransactions = (messages: SMSMessage[]): Transaction[] =>
  messages
    .map(parseMessage)
    .filter((t): t is Transaction => t !== null);
