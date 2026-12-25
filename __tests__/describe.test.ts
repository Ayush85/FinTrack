import {detailOf, nameOf, titleOf} from '../src/services/describe';
import {Transaction} from '../src/types';

const txn = (t: Partial<Transaction>): Transaction => ({
  id: '1',
  type: 'Debit',
  amount: 100,
  category: 'Payment',
  message: '',
  address: 'NABIL_ALERT',
  platform: 'Nabil',
  date: new Date(2026, 11, 19),
  source: 'sms',
  account: 'Nabil Bank ••4821',
  ...t,
});

describe('what a transaction is called', () => {
  it('uses the name, with the category and account under it', () => {
    const t = txn({merchant: 'Daraz'});
    expect(titleOf(t)).toBe('Daraz');
    expect(detailOf(t)).toBe('Payment, Nabil ••4821');
  });

  it('says what it was when no name is known', () => {
    for (const merchant of [undefined, '', 'Nabil Bank', 'nabil_alert']) {
      const t = txn({merchant});
      expect(nameOf(t)).toBe('');
      expect(titleOf(t)).toBe('Payment');
      expect(detailOf(t)).toBe('Nabil ••4821');
    }
  });

  it('falls back to expense or income without a category', () => {
    const t = {merchant: '', category: 'Other'} as const;
    expect(titleOf(txn(t))).toBe('Expense');
    expect(titleOf(txn({...t, type: 'Credit'}))).toBe('Income');
    expect(titleOf(txn({...t, type: 'Recharge'}))).toBe('Expense');
  });

  it('keeps the telecom name on a recharge', () => {
    const t = txn({
      category: 'Mobile Recharge',
      merchant: 'Nepal Telecom',
      account: 'Nepal Telecom',
    });
    expect(titleOf(t)).toBe('Nepal Telecom');
    expect(detailOf(t)).toBe('Recharge');
  });

  it('adds a note once', () => {
    expect(detailOf(txn({merchant: 'Daraz', note: 'shoes'}))).toBe(
      'Payment, Nabil ••4821, shoes',
    );
    const manual = {
      source: 'manual',
      address: 'Cash',
      account: 'Cash',
    } as const;
    const lunch = txn({...manual, merchant: 'Lunch', note: 'Lunch'});
    expect([titleOf(lunch), detailOf(lunch)]).toEqual([
      'Lunch',
      'Payment, Cash',
    ]);
    const plain = txn({...manual, merchant: 'Cash spend'});
    expect([titleOf(plain), detailOf(plain)]).toEqual(['Payment', 'Cash']);
  });
});
