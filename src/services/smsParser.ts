import {Transaction, SMSMessage} from '../types';
import {
  TRANSACTION_CATEGORIES,
  TRANSACTION_TYPES,
  TransactionCategory,
  TransactionType,
} from '../constants';
import {CURRENCY_NAMES, ForeignCurrency} from '../utils/currency';

/**
 * Pure SMS-to-transaction parsing. No React Native imports, so it is easy to test.
 */

/** A full phone number (7+ digits). Short codes such as 1415 are kept. */
const PERSONAL_NUMBER = /^\+?\d[\d ()-]{6,}$/;
const OTP =
  /\botp\b|one[- ]time (?:password|pin|code)|verification code|security code/i;

/**
 * A bank or company sender in India, e.g. "VM-HDFCBK-S": operator and circle, name, message
 * type. Indian operators have had to add that last letter since May 2025, and only SMS from the
 * last 400 days are read, so a sender without it is not taken as Indian.
 */
const INDIAN_SENDER = /^[A-Z]{2}-([A-Z0-9]{3,11})-[PSTG]$/i;

/** "HDFCBK" for an Indian sender such as "VM-HDFCBK-S", or null for any other. */
export const indianSenderName = (address: string): string | null =>
  INDIAN_SENDER.exec(address.trim())?.[1].toUpperCase() ?? null;

const NPR_AMOUNT = /(?:NPR|Rs\.?|रु\.?)\s*([\d,]+(?:\.\d{1,2})?)/gi;
/** The same for an Indian sender, whose "Rs" is Indian rupees. */
const NPR_CODE_AMOUNT = /NPR\s*([\d,]+(?:\.\d{1,2})?)/gi;
const BALANCE_CONTEXT =
  /(?:bal(?:ance)?|avl|available|lmt|limit)(?:\s+(?:is|of))?\W*$/i;
const OTHER_AMOUNT_PATTERNS = [
  /Amount\s*[:]?\s*([\d,]+(?:\.\d{1,2})?)/i,
  /\bof\s*([\d,]+\.\d{2})/i,
];
/** "A/C X1234 debited by 20.0": some Indian banks name no currency at all. */
const INDIAN_PLAIN_AMOUNT =
  /\b(?:debited|credited)\s+(?:by|with|for)\s+([\d,]+(?:\.\d{1,2})?)\b/i;
const FALLBACK_AMOUNT = /([\d,]+\.\d{2})/;
const CODES = Object.keys(CURRENCY_NAMES).join('|');
/** "USD 10.00", "US$10", "S$ 5" or "₹500". */
const FOREIGN_AMOUNT = new RegExp(
  `(?:\\b(${CODES})\\b\\.?|\\b([A-Z]{1,3})\\$|([$€£₹]))\\s*([\\d,]+(?:\\.\\d{1,2})?)`,
  'gi',
);
/** The same, with "Rs" as Indian rupees. */
const INDIAN_AMOUNT = new RegExp(
  `(?:\\b(${CODES})\\b\\.?|\\b([A-Z]{1,3})\\$|([$€£₹]|\\bRs\\.?|रु\\.?))\\s*([\\d,]+(?:\\.\\d{1,2})?)`,
  'gi',
);
/** "10.00 USD". Not "1234 USD 10.00", where the code belongs to the next number. */
const AMOUNT_THEN_CODE = new RegExp(
  `([\\d,]+(?:\\.\\d{1,2})?)\\s*(${CODES})\\b(?!\\.?\\s*\\d)`,
  'gi',
);
const DOLLARS: Record<string, ForeignCurrency> = {
  US: 'USD',
  USD: 'USD',
  S: 'SGD',
  SG: 'SGD',
  A: 'AUD',
  AU: 'AUD',
  C: 'CAD',
  CA: 'CAD',
  HK: 'HKD',
};
const SIGN_CURRENCY: Record<string, ForeignCurrency> = {
  $: 'USD',
  '€': 'EUR',
  '£': 'GBP',
};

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

export interface Money {
  amount: number;
  /** Unset for Nepali rupees. */
  currency?: ForeignCurrency;
}

/** Amounts that are part of a balance or a card limit ("Avl Bal NPR 5,000.00") don't count. */
const isBalance = (text: string, at: number) =>
  BALANCE_CONTEXT.test(text.slice(Math.max(0, at - 24), at));

/**
 * The first amount in another currency. `unknown` is true when there is one in a currency the
 * app can't name, such as "NZ$ 10".
 */
const findForeign = (
  text: string,
  indian: boolean,
): {money: Money | null; unknown: boolean} => {
  let unknown = false;
  for (const m of text.matchAll(indian ? INDIAN_AMOUNT : FOREIGN_AMOUNT)) {
    const [, code, dollar, sign, digits] = m;
    const amount = toNumber(digits);
    if (amount === null || isBalance(text, m.index ?? 0)) {
      continue;
    }
    const currency = code
      ? (code.toUpperCase() as ForeignCurrency)
      : dollar
      ? DOLLARS[dollar.toUpperCase()]
      : SIGN_CURRENCY[sign] ?? 'INR';
    if (currency) {
      return {money: {amount, currency}, unknown};
    }
    unknown = true;
  }
  for (const m of text.matchAll(AMOUNT_THEN_CODE)) {
    const amount = toNumber(m[1]);
    if (amount !== null && !isBalance(text, m.index ?? 0)) {
      return {
        money: {amount, currency: m[2].toUpperCase() as ForeignCurrency},
        unknown,
      };
    }
  }
  return {money: null, unknown};
};

/**
 * Finds the transaction amount and its currency. An amount in Nepali rupees wins, so a card
 * payment abroad counts as what the bank charged when the SMS says it.
 */
export const extractMoney = (text: string, address = ''): Money | null => {
  const indian = indianSenderName(address) !== null;
  for (const m of text.matchAll(indian ? NPR_CODE_AMOUNT : NPR_AMOUNT)) {
    const amount = toNumber(m[1]);
    if (amount !== null && !isBalance(text, m.index ?? 0)) {
      return {amount};
    }
  }
  const {money, unknown} = findForeign(text, indian);
  if (money || unknown) {
    return money;
  }
  const patterns = [
    ...(indian ? [INDIAN_PLAIN_AMOUNT] : []),
    ...OTHER_AMOUNT_PATTERNS,
    FALLBACK_AMOUNT,
  ];
  for (const p of patterns) {
    const amount = toNumber(text.match(p)?.[1] ?? '');
    if (amount !== null) {
      return indian ? {amount, currency: 'INR'} : {amount};
    }
  }
  return null;
};

export const detectPlatform = (body: string, address: string): string => {
  if (indianSenderName(address)) {
    // The rules below are for Nepali banks and wallets.
    return '';
  }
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
const REMINDER =
  /\bis due\b|\bdue (?:date|on)\b|please (?:pay|maintain)|\breminder\b|\bwill be (?:auto[- ]?)?(?:debited|deducted|charged)\b/;
/** Words that show money actually moved, which outweigh promo or reminder words. */
const DONE =
  /\b(?:has|have) been\b|\b(?:is|was) (?:debited|credited)\b|\bsuccessful(?:ly)?\b/;

/** True when the SMS is not a transaction even though it mentions an amount. */
export const isNotTransaction = (tl: string): boolean =>
  FAILED.test(tl) || ((PROMO.test(tl) || REMINDER.test(tl)) && !DONE.test(tl));

/** Money back from a payment. "Refund policy" alone is not a refund. */
const REFUND =
  /\brefund(?:ed)?\b(?! (?:policy|terms))|\breversed\b|\breversal\b/;

const LABEL_RULES: Array<[RegExp, Label]> = [
  // Money back from a payment.
  [REFUND, 'payment'],
  [
    /wallet load|load wallet|load for|(?:esewa|khalti|ime ?pay|wallet) load|loaded (?:to|in(?:to)?) (?:your )?(?:\w+ )?wallet/,
    'wallet_load',
  ],
  [/top ?-?up|prepaid|recharg/, 'prepaid_topup'],
  [
    /fund transfer|transferred|\btrf to\b|\bsent (?:rs|inr|npr|₹)|debited\b(?:[^.]|\.\d)*\band credited\b|\bsent to\b|\breceived\b(?:[^.]|\.\d)*\bfrom\b|\bft\b|connect ?ips|\bips\b|credited\b(?:[^.]|\.\d)*\bfrom (?!your\b)/,
    'fund_transfer',
  ],
  [
    /ecom|\bpos\b|purchase|\bpur\b|\bpaid\b|payment|\bused for\b|\bspent\b|\bqr\b|\bemi\b|install?ment|premium|\bbill\b|(?:debited|\bdr\b|\btxn\b)(?:[^.]|\.\d)*\bat (?!(?:\w+ ){0,3}atm\b)/,
    'payment',
  ],
  [/debited\b[^]*\bupi\b|\bupi\b[^]*\bdebited\b/, 'payment'],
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
  /debited|withdrawn|\bdr\b|\bpaid\b|payment|purchase|\bpur\b|\bpos\b|\bsent (?:to\b|rs|inr|npr|₹)|\btrf to\b|transferred (?:to|from your)|\bused for\b|\bspent\b/;
const CREDIT_CUES =
  /credited|deposited|received|\brefund(?:ed)?\b(?! (?:policy|terms))|reversed|reversal|\bcr\b/;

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
  const money = extractMoney(body, address);
  if (money === null) {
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
    ...money,
    category: CATEGORY_BY_LABEL[label],
    message: body,
    address,
    platform,
    date,
  };
};

export const parseTransactions = (messages: SMSMessage[]): Transaction[] =>
  messages.map(parseMessage).filter((t): t is Transaction => t !== null);
