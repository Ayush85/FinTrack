import {SMSMessage} from '../types';
import {currencyCode} from '../utils/currency';
import {isPersonalNumber, parseMessage} from './smsParser';

/**
 * Builds a labelling sheet from bank and wallet SMS, for training the on-device classifier.
 * Only debug builds and the labelling test build show the export button; Play builds don't.
 * Nothing is sent anywhere unless the user picks a destination in the share sheet.
 */

const NOT_A_TRANSACTION = 'Not a transaction';
const OTP =
  /\botp\b|one[- ]time (?:password|pin|code)|verification code|security code/i;

/** Newest messages exported at most. */
export const EXPORT_ROW_LIMIT = 3000;

const SCRUBBERS: Array<[RegExp, string]> = [
  // Email addresses.
  [/[\w.+-]+@[\w-]+\.[\w.]+/g, '<EMAIL>'],
  // Greeting names: "Dear Ram Bahadur," -> "Dear <NAME>,". Without a comma, only the next word.
  [
    /\b(Dear|Hi|Hello)\s+[A-Za-z.]+(?:\s+[A-Za-z.]+){0,3}(?=\s*,)/gi,
    '$1 <NAME>',
  ],
  [/\b(Dear|Hi|Hello)\s+(?!<NAME>)[A-Za-z.]+\b/gi, '$1 <NAME>'],
  // Names after from/to/by: "from RAM SHARMA" -> "from <NAME>". Merchants are masked too.
  [
    /\b(from|to|by)\s+(?:Mr\.?|Mrs\.?|Ms\.?)?\s*[A-Z][A-Za-z]+(?:\s+[A-Z][A-Za-z]+){1,3}/g,
    '$1 <NAME>',
  ],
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
  SCRUBBERS.reduce(
    (out, [pattern, replacement]) => out.replace(pattern, replacement),
    text,
  );

export interface ExportRow {
  sender: string;
  date: string;
  body: string;
  /** Pre-filled answer: your own edit in the app if there is one, else the rules. */
  label: string;
  type: string;
  amount: string;
  /** Who filled label, type and amount: "you" (an edit in the app) or "rules". */
  labelledBy: 'you' | 'rules';
  ruleCategory: string;
  ruleType: string;
  ruleAmount: string;
  /** The currency of both amounts, e.g. NPR or INR. */
  currency: string;
  /** The small classifier's guess, when a model is given. */
  modelLabel: string;
  modelConfidence: string;
  /** "yes" when the row most needs a look: the rules and the classifier disagree. */
  check: 'yes' | '';
}

/** What the user changed in the app for an SMS, by transaction id. */
export interface ExportEdit {
  label?: string;
  type?: string;
  amount?: number;
}

export interface ExportOptions {
  limit?: number;
  /** Returns the classifier's label and confidence for a text. */
  classify?: (text: string) => {label: string; confidence: number};
  edits?: Record<string, ExportEdit>;
}

/** True for messages worth labelling: from a bank, wallet or service sender, and not an OTP. */
export const isExportable = (msg: SMSMessage): boolean => {
  const body = msg.body ?? '';
  const address = (msg.address ?? '').trim();
  return (
    body.length > 0 &&
    address.length > 0 &&
    !isPersonalNumber(address) &&
    !OTP.test(body)
  );
};

const dayOf = (value: SMSMessage['date']): string => {
  const d = new Date(Number(value));
  return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10);
};

/**
 * The newest bank and wallet SMS, capped at the limit, with answers pre-filled so a person only
 * fixes the wrong ones. Rows marked check come first.
 */
export const buildExportRows = (
  messages: SMSMessage[],
  {limit = EXPORT_ROW_LIMIT, classify, edits = {}}: ExportOptions = {},
): ExportRow[] => {
  const rows = messages
    .filter(isExportable)
    .sort((a, b) => Number(b.date ?? 0) - Number(a.date ?? 0))
    .slice(0, limit)
    .map((msg): ExportRow => {
      const txn = parseMessage(msg);
      const ruleCategory = txn ? txn.category : NOT_A_TRANSACTION;
      const ruleType = txn ? txn.type : '';
      const ruleAmount = txn ? String(txn.amount) : '';
      const edit = txn ? edits[txn.id] : undefined;
      const guess = classify?.(msg.body);
      return {
        sender: (msg.address ?? '').trim(),
        date: dayOf(msg.date),
        body: scrubBody(msg.body),
        label: edit?.label ?? ruleCategory,
        type: edit?.label === NOT_A_TRANSACTION ? '' : edit?.type ?? ruleType,
        amount:
          edit?.label === NOT_A_TRANSACTION
            ? ''
            : edit?.amount !== undefined
            ? String(edit.amount)
            : ruleAmount,
        labelledBy: edit ? 'you' : 'rules',
        ruleCategory,
        ruleType,
        ruleAmount,
        currency: txn ? currencyCode(txn.currency) : '',
        modelLabel: guess?.label ?? '',
        modelConfidence: guess ? guess.confidence.toFixed(2) : '',
        check: !edit && guess && guess.label !== ruleCategory ? 'yes' : '',
      };
    });
  return [...rows.filter(r => r.check), ...rows.filter(r => !r.check)];
};

const csvCell = (value: string): string =>
  /[",\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;

export const EXPORT_HEADER = [
  'check',
  'sender',
  'date',
  'body',
  'label',
  'type',
  'amount',
  'labelled_by',
  'rule_category',
  'rule_type',
  'rule_amount',
  'model_label',
  'model_confidence',
  'currency',
];

/** CSV ready for a spreadsheet: fix label, type or amount where they are wrong. */
export const toCsv = (rows: ExportRow[]): string =>
  [
    EXPORT_HEADER.join(','),
    ...rows.map(r =>
      [
        r.check,
        r.sender,
        r.date,
        r.body,
        r.label,
        r.type,
        r.amount,
        r.labelledBy,
        r.ruleCategory,
        r.ruleType,
        r.ruleAmount,
        r.modelLabel,
        r.modelConfidence,
        r.currency,
      ]
        .map(csvCell)
        .join(','),
    ),
  ].join('\n');
