import {
  EMPTY_USER_DATA,
  MAX_CORRECTIONS,
  addManual,
  applyUserData,
  deleteManual,
  editSms,
  hiddenCount,
  resetSms,
  setBudget,
  unhideAll,
  updateManual,
} from '../src/services/userData';
import {Transaction} from '../src/types';

const sms = (
  id: string,
  day: number,
  over: Partial<Transaction> = {},
): Transaction => ({
  id,
  type: 'Debit',
  amount: 100,
  category: 'Payment',
  message: `msg ${id}`,
  address: 'NABIL',
  platform: 'Nabil Bank',
  date: new Date(2026, 11, day),
  ...over,
});

describe('user data', () => {
  it('merges manual entries with SMS, newest first', () => {
    const d = addManual(
      EMPTY_USER_DATA,
      {
        type: 'Debit',
        amount: 50,
        category: 'Payment',
        note: 'Tea',
        date: new Date(2026, 11, 5).getTime(),
      },
      1,
    );
    const out = applyUserData([sms('a', 4), sms('b', 6)], d);
    expect(out.map(t => t.id)).toEqual(['b', 'manual-1-0', 'a']);
    expect(out[1]).toMatchObject({
      source: 'manual',
      note: 'Tea',
      amount: 50,
      address: 'Cash',
    });
  });

  it('applies an edit and logs a correction with the parser value', () => {
    const original = sms('a', 4);
    const d = editSms(
      EMPTY_USER_DATA,
      original,
      {category: 'Fund Transfer', note: 'rent'},
      9,
    );
    const [t] = applyUserData([original], d);
    expect(t).toMatchObject({
      category: 'Fund Transfer',
      note: 'rent',
      edited: true,
    });
    expect(d.corrections).toEqual([
      {
        id: 'a',
        message: 'msg a',
        address: 'NABIL',
        label: 'Fund Transfer',
        type: 'Debit',
        amount: 100,
        was: {label: 'Payment', type: 'Debit', amount: 100},
        at: 9,
      },
    ]);
  });

  it('logs no correction when only the note changes', () => {
    const d = editSms(EMPTY_USER_DATA, sms('a', 4), {note: 'hi'});
    expect(d.corrections).toHaveLength(0);
    expect(d.edits.a.note).toBe('hi');
  });

  it('hides a non-transaction and can show it again', () => {
    const original = sms('a', 4);
    let d = editSms(EMPTY_USER_DATA, original, {hidden: true});
    expect(applyUserData([original], d)).toHaveLength(0);
    expect(hiddenCount(d)).toBe(1);
    expect(d.corrections[0].label).toBe('Not a transaction');
    d = unhideAll(d);
    expect(applyUserData([original], d)).toHaveLength(1);
    expect(d.corrections).toHaveLength(0);
  });

  it('keeps one correction per SMS and resets cleanly', () => {
    const original = sms('a', 4);
    let d = editSms(EMPTY_USER_DATA, original, {amount: 120});
    d = editSms(d, original, {amount: 130});
    expect(d.corrections).toHaveLength(1);
    expect(d.corrections[0].amount).toBe(130);
    d = resetSms(d, 'a');
    expect(d.edits).toEqual({});
    expect(d.corrections).toEqual([]);
    expect(applyUserData([original], d)[0].edited).toBeUndefined();
  });

  it('caps the correction log', () => {
    let d = EMPTY_USER_DATA;
    for (let i = 0; i < MAX_CORRECTIONS + 5; i++) {
      d = editSms(d, sms(`s${i}`, 1), {amount: 1});
    }
    expect(d.corrections).toHaveLength(MAX_CORRECTIONS);
    expect(d.corrections[0].id).toBe('s5');
  });

  it('updates and deletes manual entries', () => {
    let d = addManual(
      EMPTY_USER_DATA,
      {type: 'Credit', amount: 10, category: 'Deposit', note: '', date: 0},
      1,
    );
    const id = d.manual[0].id;
    d = updateManual(d, {...d.manual[0], amount: 20});
    expect(d.manual[0].amount).toBe(20);
    d = deleteManual(d, id);
    expect(d.manual).toEqual([]);
  });
});

describe('merchant, account and budgets', () => {
  it('adds merchant and account, and keeps a renamed merchant', () => {
    const original = sms('a', 4, {
      message: 'A/c XXXX1234 debited NPR 100.00 at DARAZ.',
      platform: 'Nabil',
    });
    expect(applyUserData([original], EMPTY_USER_DATA)[0]).toMatchObject({
      merchant: 'Daraz',
      account: 'Nabil Bank ••1234',
    });
    const d = editSms(EMPTY_USER_DATA, original, {merchant: 'Daraz Mall'});
    expect(applyUserData([original], d)[0].merchant).toBe('Daraz Mall');
  });

  it('replaces a wrong "Npr" name saved with an edit, but keeps the edit', () => {
    const original = sms('n', 19, {
      message: 'Your A/C XXXX1234 has been debited by NPR 2,460.00 on 19/12/2026.',
      platform: 'Nabil',
    });
    const d = editSms(EMPTY_USER_DATA, original, {merchant: 'Npr', note: 'rent'});
    expect(applyUserData([original], d)[0]).toMatchObject({merchant: '', note: 'rent'});
  });

  it('puts manual entries in Cash unless told otherwise', () => {
    const d = addManual(EMPTY_USER_DATA, {
      type: 'Debit',
      amount: 5,
      category: 'Payment',
      note: 'Momo',
      date: 0,
    });
    expect(applyUserData([], d)[0]).toMatchObject({
      account: 'Cash',
      merchant: 'Momo',
    });
  });

  it('sets and removes a budget', () => {
    let d = setBudget(EMPTY_USER_DATA, 'Payment', 500);
    expect(d.budgets).toEqual({Payment: 500});
    d = setBudget(d, 'Payment', 0);
    expect(d.budgets).toEqual({});
  });
});
