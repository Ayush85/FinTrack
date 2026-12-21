import {SMSMessage} from '../types';
import {isPersonalNumber, parseMessage} from './smsParser';

/**
 * Builds a labelling sheet from bank and wallet SMS, for training the on-device classifier.
 * Debug builds only: the export button is hidden in release builds, and nothing is sent
 * anywhere unless the user picks a destination in the share sheet.
 */

const OTP = /\botp\b|one[- ]time (?:password|pin|code)|verification code|security code/i;

/** Most rows a single share can carry; Android rejects very large share intents. */
export const EXPORT_ROW_LIMIT = 1500;

const SCRUBBERS: Array<[RegExp, string]> = [
  // Email addresses.
  [/[\w.+-]+@[\w-]+\.[\w.]+/g, '<EMAIL>'],
  // Greeting names: "Dear Ram Bahadur," -> "Dear <NAME>,". Without a comma, only the next word.
  [/\b(Dear|Hi|Hello)\s+[A-Za-z.]+(?:\s+[A-Za-z.]+){0,3}(?=\s*,)/gi, '$1 <NAME>'],
  [/\b(Dear|Hi|Hello)\s+(?!<NAME>)[A-Za-z.]+\b/gi, '$1 <NAME>'],
  // Names after from/to/by: "from RAM SHARMA" -> "from <NAME>". Merchants are masked too.
  [/\b(from|to|by)\s+(?:Mr\.?|Mrs\.?|Ms\.?)?\s*[A-Z][A-Za-z]+(?:\s+[A-Z][A-Za-z]+){1,3}/g, '$1 <NAME>'],
  // Masked account numbers such as XXXX1234 or **1234: keep the mask, hide the digits.
  [/([Xx*]{2,})\d{2,}/g, '$1####'],
  // Reference and transaction ids: tokens of 6+ characters that mix letters and digits.
  [/\b(?=[A-Za-z0-9]*\d)(?=[A-Za-z0-9]*[A-Za-z])[A-Za-z0-9]{6,}\b/g, '<REF>'],
  // Account, phone and card numbers: 8+ digits with no separator (amounts have commas or decimals).
  [/\b\d{8,}\b/g, '<NUM>'],
  // Numbers split by spaces or dashes, such as 9801-234-567.
  [/\b\d{3,}(?:[ -]\d{3,}){2,}\b/g, '<NUM>'],
];

/** Masks names, account numbers, phone numbers and reference ids. Amounts and dates stay. */
export const scrubBody = (text: string): string =>
  SCRUBBERS.reduce((out, [pattern, replacement]) => out.replace(pattern, replacement), text);

export interface ExportRow {
  sender: string;
  date: string;
  body: string;
  ruleCategory: string;
  ruleType: string;
  ruleAmount: string;
}

/** True for messages worth labelling: from a bank, wallet or service sender, and not an OTP. */
export const isExportable = (msg: SMSMessage): boolean => {
  const body = msg.body ?? '';
  const address = (msg.address ?? '').trim();
  return body.length > 0 && address.length > 0 && !isPersonalNumber(address) && !OTP.test(body);
};

const dayOf = (value: SMSMessage['date']): string => {
  const d = new Date(Number(value));
  return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10);
};

/** Newest first, capped at EXPORT_ROW_LIMIT. Rule results are included so labelling starts pre-filled. */
export const buildExportRows = (messages: SMSMessage[], limit = EXPORT_ROW_LIMIT): ExportRow[] =>
  messages
    .filter(isExportable)
    .sort((a, b) => Number(b.date ?? 0) - Number(a.date ?? 0))
    .slice(0, limit)
    .map(msg => {
      const txn = parseMessage(msg);
      return {
        sender: (msg.address ?? '').trim(),
        date: dayOf(msg.date),
        body: scrubBody(msg.body),
        ruleCategory: txn ? txn.category : 'Not a transaction',
        ruleType: txn ? txn.type : '',
        ruleAmount: txn ? String(txn.amount) : '',
      };
    });

const csvCell = (value: string): string =>
  /[",\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;

export const EXPORT_HEADER = [
  'sender',
  'date',
  'body',
  'rule_category',
  'rule_type',
  'rule_amount',
  'label',
  'type',
  'amount',
];

/** CSV with empty label, type and amount columns for a person to fill in. */
export const toCsv = (rows: ExportRow[]): string =>
  [
    EXPORT_HEADER.join(','),
    ...rows.map(r =>
      [r.sender, r.date, r.body, r.ruleCategory, r.ruleType, r.ruleAmount, '', '', '']
        .map(csvCell)
        .join(','),
    ),
  ].join('\n');
