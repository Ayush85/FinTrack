import {Transaction} from '../types';
import {indianSenderName} from './smsParser';

/**
 * Adds a readable merchant name and the account (bank or wallet) to an SMS transaction.
 * Pure text rules, kept apart from the parser so the two can change on their own.
 */

/** Well-known names, matched anywhere in the text, shown as written here. */
const KNOWN_MERCHANTS: Array<[RegExp, string]> = [
  [/daraz/i, 'Daraz'],
  [/foodmandu/i, 'Foodmandu'],
  [/pathao/i, 'Pathao'],
  [/\bindrive/i, 'inDrive'],
  [/netflix/i, 'Netflix'],
  [/spotify/i, 'Spotify'],
  [/google/i, 'Google'],
  [/\bncell\b/i, 'Ncell'],
  [/\bntc\b|nt prepaid|nepal telecom/i, 'Nepal Telecom'],
  [/\bnea\b|electricity/i, 'Electricity (NEA)'],
  [/worldlink/i, 'WorldLink'],
  [/vianet/i, 'Vianet'],
  [/bhatbhateni/i, 'Bhatbhateni'],
  [/salary/i, 'Salary'],
  [/\batm\b/i, 'ATM'],
];

const PLATFORM_NAMES: Record<string, string> = {
  Esewa: 'eSewa',
  Khalti: 'Khalti',
  NMB: 'NMB Bank',
  Nabil: 'Nabil Bank',
  NT: 'Nepal Telecom',
};

/** Common Indian banks, by the name inside a sender such as "VM-HDFCBK-S". */
const INDIAN_BANKS: Array<[RegExp, string]> = [
  [/^HDFC/, 'HDFC Bank'],
  [/^ICICI/, 'ICICI Bank'],
  [/SBI/, 'SBI'],
  [/^AXIS/, 'Axis Bank'],
  [/^KOTAK/, 'Kotak Bank'],
];

/** The bank behind a sender. The same one whichever operator carried the SMS. */
const senderName = (address: string): string => {
  const indian = indianSenderName(address);
  return indian
    ? INDIAN_BANKS.find(([re]) => re.test(indian))?.[1] ?? indian
    : address;
};

/** Words that end a merchant name. */
const STOP =
  /\s(?:on|via|ref|reference|avl|available|bal|balance|dated|date|for|from|with|is|has|refno|txn|transaction|thank|rs|npr|inr)\b|\sa\/c\b|[.,;:()|]|\s\d/i;

/** Words that are never a merchant: currency codes and generic SMS words. */
const NOT_A_NAME =
  /^(?:neft|imps|rtgs|upi|npr|nrs|rs|inr|usd|eur|gbp|sgd|aud|cad|jpy|cny|aed|qar|sar|myr|thb|hkd|chf|krw|dear|customer|sir|madam|user|you|your|self|the|a|an|a\/c|ac|acct|account|card|debit|credit|mobile|amount|txn|transaction)$/i;

/** True when a name is a currency code or a generic word, e.g. "Npr" from "by NPR 2,460". */
export const isNotAName = (name: string): boolean =>
  NOT_A_NAME.test(name.trim().split(/\s+/)[0] ?? '');

const titleCase = (s: string) =>
  s
    .toLowerCase()
    .split(/\s+/)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');

const cleanName = (raw: string): string | null => {
  const cut = raw
    .split(STOP)[0]
    .trim()
    .replace(/[^A-Za-z0-9 &'-]/g, '')
    .trim();
  const words = cut.split(/\s+/).filter(Boolean).slice(0, 3);
  if (words.length === 0 || isNotAName(words[0])) {
    return null;
  }
  const name = words.join(' ');
  return name.length >= 2 ? titleCase(name) : null;
};

const CONTEXT_PATTERNS = [
  /\b(?:at|@)\s+([A-Za-z][^\n]{1,40})/i,
  /\b(?:paid|payment|transferred|sent|trf)\s+to\s+([A-Za-z][^\n]{1,40})/i,
  // "Sent Rs.20.00 From HDFC Bank A/C *1234 To SWIGGY".
  /\bsent\b[^]*?\bto\s+([A-Za-z][^\n]{1,40})/i,
  /\bby\s+([A-Za-z][^\n]{1,40})/i,
  /\bfrom\s+([A-Za-z][^\n]{1,40})/i,
];

/**
 * A readable merchant or counterparty name, or '' when the SMS names nobody. The bank or
 * wallet is in the account field, so it is not repeated here.
 */
export const extractMerchant = (body: string, platform = ''): string => {
  for (const [re, name] of KNOWN_MERCHANTS) {
    if (re.test(body)) {
      return name;
    }
  }
  for (const re of CONTEXT_PATTERNS) {
    const m = body.match(re);
    const name = m && cleanName(m[1]);
    if (name && !/^(?:a\/c|ac)\b/i.test(name)) {
      return name;
    }
  }
  // A telecom's own SMS is about the telecom.
  return platform === 'NT' ? PLATFORM_NAMES.NT : '';
};

const ACCOUNT_DIGITS =
  /\b(?:a\/c|ac|acct|account)\s*(?:no\.?\s*)?[:#]?\s*[\dx*]*?(\d{4})\b/i;

/** The bank or wallet, with the last digits of the account when the SMS gives them. */
export const extractAccount = (
  body: string,
  platform: string,
  address: string,
): string => {
  const name = PLATFORM_NAMES[platform] ?? senderName(address ?? 'Unknown');
  const digits = body.match(ACCOUNT_DIGITS);
  return digits ? `${name} ••${digits[1].slice(-4)}` : name;
};

export const CASH_ACCOUNT = 'Cash';

export const enrich = (txn: Transaction): Transaction => ({
  ...txn,
  merchant:
    txn.merchant && !isNotAName(txn.merchant)
      ? txn.merchant
      : extractMerchant(txn.message, txn.platform),
  account:
    txn.account ?? extractAccount(txn.message, txn.platform, txn.address),
});
