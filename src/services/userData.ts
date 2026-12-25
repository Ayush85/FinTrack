import AsyncStorage from '@react-native-async-storage/async-storage';
import {Transaction} from '../types';
import {TransactionCategory, TransactionType} from '../constants';
import {CASH_ACCOUNT, enrich, isNotAName} from './enrich';

/**
 * What the user adds or changes on the phone: manual entries, edits to SMS transactions,
 * and a log of corrections. Stored with AsyncStorage as JSON. SMS transactions themselves are
 * not stored; they are read from the inbox again on each refresh and the edits applied on top.
 */
const KEY = 'fintrack_user_data_v1';
/** Keeps the correction log small. The newest entries are kept. */
export const MAX_CORRECTIONS = 2000;

export const NOT_A_TRANSACTION = 'Not a transaction';

export interface TransactionEdit {
  category?: TransactionCategory;
  type?: TransactionType;
  amount?: number;
  note?: string;
  /** The user's name for the merchant. */
  merchant?: string;
  /** The user said this SMS is not a transaction. */
  hidden?: boolean;
}

/**
 * One user correction of an SMS transaction. Labels use the same names as the classifier
 * training data (ml/README.md), so these can later be used to train or tune it on the phone.
 */
export interface Correction {
  id: string;
  message: string;
  address: string;
  label: TransactionCategory | typeof NOT_A_TRANSACTION;
  type: TransactionType;
  amount: number;
  /** What the parser had decided. */
  was: {label: TransactionCategory; type: TransactionType; amount: number};
  at: number;
}

export interface StoredManual {
  id: string;
  type: TransactionType;
  amount: number;
  category: TransactionCategory;
  note: string;
  /** Epoch milliseconds. */
  date: number;
  merchant?: string;
  /** Defaults to Cash. */
  account?: string;
}

export interface UserData {
  manual: StoredManual[];
  edits: Record<string, TransactionEdit>;
  corrections: Correction[];
  /** Monthly limits by category, or ALL_SPENDING for the total. */
  budgets: Record<string, number>;
}

export const EMPTY_USER_DATA: UserData = {
  manual: [],
  edits: {},
  corrections: [],
  budgets: {},
};

export const loadUserData = async (): Promise<UserData> => {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? {...EMPTY_USER_DATA, ...JSON.parse(raw)} : EMPTY_USER_DATA;
  } catch {
    return EMPTY_USER_DATA;
  }
};

export const saveUserData = (data: UserData): Promise<void> =>
  AsyncStorage.setItem(KEY, JSON.stringify(data));

/** Stand-ins for the name of a manual entry that has none. */
export const CASH_NAMES = ['Cash spend', 'Cash received'];

const manualToTransaction = (m: StoredManual): Transaction => ({
  id: m.id,
  type: m.type,
  amount: m.amount,
  category: m.category,
  message: m.note,
  note: m.note,
  address: 'Cash',
  platform: 'Manual',
  date: new Date(m.date),
  source: 'manual',
  merchant: m.merchant || m.note || CASH_NAMES[m.type === 'Credit' ? 1 : 0],
  account: m.account || CASH_ACCOUNT,
});

/** SMS transactions with the user's edits applied, plus manual entries, newest first. */
export const applyUserData = (
  sms: Transaction[],
  data: UserData,
): Transaction[] => {
  const out: Transaction[] = [];
  for (const txn of sms) {
    const edit = data.edits[txn.id];
    if (!edit) {
      out.push(enrich({...txn, source: 'sms'}));
    } else if (!edit.hidden) {
      const base = enrich(txn);
      out.push({
        ...base,
        source: 'sms',
        edited: true,
        category: edit.category ?? txn.category,
        type: edit.type ?? txn.type,
        amount: edit.amount ?? txn.amount,
        note: edit.note,
        // An edit saved while the row showed a wrong name such as "Npr" kept that name;
        // the user did not choose it, so the fresh name wins.
        merchant:
          edit.merchant && !isNotAName(edit.merchant)
            ? edit.merchant
            : base.merchant,
      });
    }
  }
  for (const m of data.manual) {
    out.push(manualToTransaction(m));
  }
  return out.sort((a, b) => b.date.getTime() - a.date.getTime());
};

export const addManual = (
  data: UserData,
  entry: Omit<StoredManual, 'id'>,
  now = Date.now(),
) => ({
  ...data,
  manual: [
    ...data.manual,
    {...entry, id: `manual-${now}-${data.manual.length}`},
  ],
});

export const updateManual = (
  data: UserData,
  entry: StoredManual,
): UserData => ({
  ...data,
  manual: data.manual.map(m => (m.id === entry.id ? entry : m)),
});

export const deleteManual = (data: UserData, id: string): UserData => ({
  ...data,
  manual: data.manual.filter(m => m.id !== id),
});

/**
 * Saves an edit to an SMS transaction. `original` is the transaction as the parser read it.
 * When the label, type or amount changes, a correction is logged (replacing any earlier one).
 */
export const editSms = (
  data: UserData,
  original: Transaction,
  edit: TransactionEdit,
  now = Date.now(),
): UserData => {
  const label = edit.hidden
    ? NOT_A_TRANSACTION
    : edit.category ?? original.category;
  const type = edit.type ?? original.type;
  const amount = edit.amount ?? original.amount;
  const changed =
    label !== original.category ||
    type !== original.type ||
    amount !== original.amount;
  const corrections = data.corrections.filter(c => c.id !== original.id);
  if (changed) {
    corrections.push({
      id: original.id,
      message: original.message,
      address: original.address,
      label,
      type,
      amount,
      was: {
        label: original.category,
        type: original.type,
        amount: original.amount,
      },
      at: now,
    });
  }
  return {
    ...data,
    edits: {...data.edits, [original.id]: edit},
    corrections: corrections.slice(-MAX_CORRECTIONS),
  };
};

/** Puts an SMS transaction back to what the parser read. */
export const resetSms = (data: UserData, id: string): UserData => {
  const edits = {...data.edits};
  delete edits[id];
  return {
    ...data,
    edits,
    corrections: data.corrections.filter(c => c.id !== id),
  };
};

export const hiddenCount = (data: UserData) =>
  Object.values(data.edits).filter(e => e.hidden).length;

/** Shows every SMS transaction the user hid. Other edits stay. */
export const unhideAll = (data: UserData): UserData => {
  const edits: Record<string, TransactionEdit> = {};
  const hiddenIds = new Set<string>();
  for (const [id, e] of Object.entries(data.edits)) {
    if (e.hidden) {
      hiddenIds.add(id);
    } else {
      edits[id] = e;
    }
  }
  return {
    ...data,
    edits,
    corrections: data.corrections.filter(c => !hiddenIds.has(c.id)),
  };
};

/** Sets a monthly budget. A limit of 0 or less removes it. */
export const setBudget = (
  data: UserData,
  key: string,
  limit: number,
): UserData => {
  const budgets = {...data.budgets};
  if (limit > 0) {
    budgets[key] = limit;
  } else {
    delete budgets[key];
  }
  return {...data, budgets};
};
