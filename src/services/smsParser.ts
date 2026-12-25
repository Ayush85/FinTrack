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

const CURRENCY_AMOUNT = /(?:NPR|Rs\.?|रु\.?)\s*([\d,]+(?:\.\d{1,2})?)/gi;
const BALANCE_CONTEXT = /(?:bal(?:ance)?|avl|available)\W*$/i;
const OTHER_AMOUNT_PATTERNS = [
  /Amount\s*[:]?\s*([\d,]+(?:\.\d{1,2})?)/i,
  /\bof\s*([\d,]+\.\d{2})/i,
];
const FALLBACK_AMOUNT = /([\d,]+\.\d{2})/;
/** An amount in another currency. INR counts as foreign: the app works in Nepali rupees. */
const FOREIGN_AMOUNT =
  /(?:\b(?:USD|EUR|GBP|SGD|AUD|CAD|JPY|CNY|AED|QAR|SAR|MYR|THB|HKD|CHF|KRW|INR)\b|\$|€|£)\s*[\d,]+(?:\.\d{1,2})?/i;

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
  const foreign = FOREIGN_AMOUNT.exec(text);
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
  if (foreign) {
    // A foreign charge with no rupee amount: never count it as rupees.
    return null;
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

/** Failed or declined attempts: no money moved. */
const FAILED =
  /\b(?:failed|declined|unsuccessful|could not be (?:processed|completed)|insufficient (?:balance|fund))/;
/** Offers, ads and reminders. */
const PROMO =
  /\b(?:offer|t&c|hurry|refer(?:ral)?|valid (?:till|until)|cashback up to|discount|win|apply now|shop now|sale|download)\b|\d+% (?:off|cashback)|\bflat rs/;
const REMINDER = /\bis due\b|\bdue (?:date|on)\b|please (?:pay|maintain)|\breminder\b/;
/** Words that show money actually moved, which outweigh promo or reminder words. */
const DONE = /\bhas been\b|\b(?:is|was) (?:debited|credited)\b|\bsuccessful(?:ly)?\b/;

/** True when the SMS is not a transaction even though it mentions an amount. */
export const isNotTransaction = (tl: string): boolean =>
  FAILED.test(tl) || ((PROMO.test(tl) || REMINDER.test(tl)) && !DONE.test(tl));

/** Money back from a payment. "Refund policy" alone is not a refund. */
const REFUND = /\brefund(?:ed)?\b(?! (?:policy|terms))|\breversed\b|\breversal\b/;

const LABEL_RULES: Array<[RegExp, Label]> = [
  // Money back from a payment.
  [REFUND, 'payment'],
  [
    /wallet load|load wallet|load for|(?:esewa|khalti|ime ?pay|wallet) load|loaded (?:to|in(?:to)?) (?:your )?(?:\w+ )?wallet/,
    'wallet_load',
  ],
  [/top ?-?up|prepaid|recharg/, 'prepaid_topup'],
  [
    /fund transfer|transferred|debited\b(?:[^.]|\.\d)*\band credited\b|\bsent to\b|\breceived\b(?:[^.]|\.\d)*\bfrom\b|\bft\b|connect ?ips|\bips\b|credited\b(?:[^.]|\.\d)*\bfrom (?!your\b)/,
    'fund_transfer',
  ],
  [
    /ecom|\bpos\b|purchase|\bpur\b|\bpaid\b|payment|\bused for\b|\bspent\b|\bqr\b|\bemi\b|install?ment|premium|\bbill\b|(?:debited|\bdr\b|\btxn\b)(?:[^.]|\.\d)*\bat (?!(?:\w+ ){0,3}atm\b)/,
    'payment',
  ],
  [/withdrawn|withdrawal|\batm\b|cash wd|debited|\bdr\b/, 'bank_withdrawal'],
  [/deposited|credited|\bcr\b|\breceived\b/, 'bank_deposit'],
];

const detectLabel = (tl: string): Label | null => {
  for (const [re, label] of LABEL_RULES) {
    if (re.test(tl)) {
      return label;
    }
  }
  return null;
};

const DEBIT_CUES =
  /debited|withdrawn|\bdr\b|\bpaid\b|payment|purchase|\bpur\b|\bpos\b|\bsent to\b|transferred (?:to|from your)|\bused for\b|\bspent\b/;
const CREDIT_CUES = /credited|deposited|received|\brefund(?:ed)?\b(?! (?:policy|terms))|reversed|reversal|\bcr\b/;

const firstIndex = (re: RegExp, tl: string): number => {
  const m = re.exec(tl);
  return m ? m.index : Infinity;
};

/**
 * Money out or in. When an SMS has words for both ("debited from your A/c and credited to
 * A/c 9876", "received payment of Rs 500"), the first one is the account holder's side.
 */
const detectType = (label: Label, tl: string): TransactionType => {
  if (label === 'prepaid_topup') {
    return TRANSACTION_TYPES.RECHARGE;
  }
  if (label === 'payment' && REFUND.test(tl)) {
    return TRANSACTION_TYPES.CREDIT;
  }
  const debitAt = firstIndex(DEBIT_CUES, tl);
  const creditAt = firstIndex(CREDIT_CUES, tl);
  if (debitAt < creditAt) {
    return TRANSACTION_TYPES.DEBIT;
  }
  if (creditAt < debitAt || label === 'bank_deposit') {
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
  if (isNotTransaction(tl)) {
    return null;
  }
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
