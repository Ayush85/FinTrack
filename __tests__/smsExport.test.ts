import {buildExportRows, scrubBody, toCsv} from '../src/services/smsExport';
import {parseMessage} from '../src/services/smsParser';
import {SMSMessage} from '../src/types';

const at = (body: string, address = 'NABIL_ALERT', date = Date.UTC(2026, 11, 20)): SMSMessage => ({
  body,
  address,
  date,
});

describe('scrubBody', () => {
  it('masks account, phone and reference numbers but keeps amounts', () => {
    expect(
      scrubBody('A/c XXXX1234 debited by NPR 1,250.00 Ref: TX9A8B7C6D. Call 9801234567'),
    ).toBe('A/c XXXX#### debited by NPR 1,250.00 Ref: <REF>. Call <NUM>');
  });

  it('masks names after a greeting and after from/to', () => {
    expect(scrubBody('Dear Ram Bahadur, Rs 500 received from Sita Sharma via Khalti')).toBe(
      'Dear <NAME>, Rs 500 received from <NAME> via Khalti',
    );
    expect(scrubBody('Dear Customer your A/c XXXX1234 is credited')).toBe(
      'Dear <NAME> your A/c XXXX#### is credited',
    );
  });

  it('masks emails and spaced numbers', () => {
    expect(scrubBody('Mail ram.k@example.com or call 980-123-4567')).toBe(
      'Mail <EMAIL> or call <NUM>',
    );
  });
});

describe('buildExportRows', () => {
  it('drops personal senders and OTPs and pre-fills answers from the rules', () => {
    const rows = buildExportRows([
      at('Your A/c XXXX1234 has been debited by NPR 1,250.00'),
      at('Hi, are we meeting today?', '+9779801234567'),
      at('Your OTP is 123456', 'ESEWA'),
      at('Get 20% off on Dashain shopping!', 'DARAZ'),
    ]);
    expect(rows).toHaveLength(2);
    const debit = rows.find(r => r.body.includes('debited'));
    expect(debit).toMatchObject({
      label: 'Withdrawal',
      type: 'Debit',
      amount: '1250',
      labelledBy: 'rules',
      ruleCategory: 'Withdrawal',
    });
    expect(debit?.date).toBe('2026-12-20');
    expect(rows.find(r => r.sender === 'DARAZ')?.label).toBe('Not a transaction');
  });

  it('uses the edits made in the app and puts disagreements first', () => {
    const msgs = [
      at('Rs 1.00 credited', 'BANK', 2),
      at('Your A/c XXXX1234 has been debited by NPR 500.00', 'BANK', 1),
    ];
    const id = parseMessage(msgs[1])?.id ?? '';
    const rows = buildExportRows(msgs, {
      classify: text => ({label: text.includes('credited') ? 'Payment' : 'Withdrawal', confidence: 0.9}),
      edits: {[id]: {label: 'Payment'}},
    });
    expect(rows[0]).toMatchObject({check: 'yes', label: 'Deposit', modelLabel: 'Payment'});
    expect(rows[1]).toMatchObject({check: '', label: 'Payment', type: 'Debit', labelledBy: 'you'});
  });

  it('keeps the newest rows up to the limit', () => {
    const rows = buildExportRows(
      [at('Rs 1.00 credited', 'BANK', 1), at('Rs 2.00 credited', 'BANK', 2)],
      {limit: 1},
    );
    expect(rows.map(r => r.body)).toEqual(['Rs 2.00 credited']);
  });
});

describe('toCsv', () => {
  it('quotes cells with commas and quotes', () => {
    const [row] = buildExportRows([at('NPR 1,250.00 "paid" to SHOP')]);
    const line = toCsv([row]).split('\n')[1];
    expect(line).toBe(
      ',NABIL_ALERT,2026-12-20,"NPR 1,250.00 ""paid"" to SHOP",Payment,Debit,1250,rules,Payment,Debit,1250,,,NPR',
    );
  });
});
