import {TransactionCategory} from '../constants';
import {Transaction} from '../types';
import {isOutflow} from '../utils';
import {CASH_NAMES} from './userData';

/** What a transaction is called on screen. One place, so every list says the same. */

const CATEGORY_NAMES: Record<TransactionCategory, string> = {
  Payment: 'Payment',
  'Mobile Recharge': 'Recharge',
  'Fund Transfer': 'Transfer',
  Withdrawal: 'Withdrawal',
  'Wallet Load': 'Wallet load',
  Deposit: 'Deposit',
  Other: '',
};

/** "Nabil Bank ••4821" to "Nabil Bank". */
const bankOf = (account = '') => account.split(' ••')[0];
const same = (a: string, b = '') =>
  a.trim().toLowerCase() === b.trim().toLowerCase();

/** The shop or person, or '' when nobody is named. The bank and the sender are not a name. */
export const nameOf = (t: Transaction): string => {
  const name = t.merchant?.trim() ?? '';
  // A telecom's own SMS is about the telecom, so its name stays.
  const unknown =
    t.source === 'manual'
      ? CASH_NAMES.includes(name)
      : same(name, t.address) ||
        (same(name, bankOf(t.account)) && t.category !== 'Mobile Recharge');
  return unknown ? '' : name;
};

/** The name, or what kind of transaction it is when there is none. */
export const titleOf = (t: Transaction): string =>
  nameOf(t) ||
  CATEGORY_NAMES[t.category] ||
  (isOutflow(t) ? 'Expense' : 'Income');

/** "Nabil ••4821", short enough that the digits are not cut off. */
export const shortAccount = (t: Transaction) =>
  t.account?.replace(' Bank ••', ' ••');

/** "Payment, Nabil ••4821", without repeating the title. */
export const detailOf = (t: Transaction): string => {
  const title = titleOf(t);
  return [CATEGORY_NAMES[t.category], shortAccount(t), t.note]
    .filter(part => part && part !== title)
    .join(', ');
};
