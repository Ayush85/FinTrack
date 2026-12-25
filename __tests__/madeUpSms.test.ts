import {MADE_UP_SMS, NOT_A_TRANSACTION} from '../ml/synthetic/madeUpSms';
import {extractAmount, parseMessage} from '../src/services/smsParser';
import {extractMerchant, isNotAName} from '../src/services/enrich';

// These SMS are made up (see ml/synthetic/madeUpSms.ts). Passing them shows the rules handle
// these formats; it is not a measure of accuracy on real SMS.
const parse = (address: string, body: string) =>
  parseMessage({address, body, date: Date.UTC(2026, 11, 24)});

describe('made-up SMS formats', () => {
  it.each(MADE_UP_SMS.map(s => [s.body, s] as const))('%s', (_body, s) => {
    const t = parse(s.address, s.body);
    if (s.label === NOT_A_TRANSACTION) {
      expect(t).toBeNull();
    } else {
      expect(t).not.toBeNull();
      expect(t?.category).toBe(s.label);
      expect(t?.type).toBe(s.type);
      expect(t?.amount).toBeCloseTo(s.amount ?? 0);
    }
  });
});

describe('money in or out', () => {
  it.each([
    ['NPR 500.00 debited from your A/C XXXX1234 and credited to A/C XXXX9876.', 'Debit'],
    ['Your A/C XXXX1234 has been credited by NPR 500.00 from RAM SHARMA.', 'Credit'],
    ['You have received payment of Rs 500.00 from RAM SHARMA.', 'Credit'],
    ['Rs 500.00 paid to RAM SHARMA. Cashback will be received in 2 days.', 'Debit'],
    ['NPR 1,499.00 has been credited to your A/c XXXX1234 as refund from DARAZ.', 'Credit'],
    ['NPR 300.00 debited for purchase. See refund policy.', 'Debit'],
    ['A/C XXXX1234 Dr NPR 2,500.00 on 24DEC26', 'Debit'],
    ['A/C XXXX1234 Cr NPR 2,500.00 on 24DEC26', 'Credit'],
  ])('%s -> %s', (body, type) => {
    expect(parse('NABIL', body)?.type).toBe(type);
  });
});

describe('foreign currency', () => {
  it('never counts a foreign amount as rupees', () => {
    const body =
      'Your Nabil Debit Card XX1234 has been used for USD 1.38 at ORACLE SINGAPORE on 20-12-2026. Avl Bal NPR 20,000.00';
    expect(extractAmount(body)).toBeNull();
    expect(parse('NABIL', body)).toBeNull();
    expect(parse('HDFC', 'INR 500.00 debited from A/c XX1234 at SWIGGY')).toBeNull();
  });

  it('uses the rupee amount when the SMS gives one', () => {
    expect(extractAmount('Card used for USD 10.00 (NPR 1,350.00) at NETFLIX.COM')).toBe(1350);
  });
});

describe('merchant names', () => {
  it('gives no name instead of the currency code', () => {
    expect(
      extractMerchant('Your A/C XXXX1234 has been debited by NPR 2,460.00 on 19/12/2026.'),
    ).toBe('');
    expect(isNotAName('Npr')).toBe(true);
    expect(isNotAName('Bhatbhateni')).toBe(false);
  });

  it('finds the shop in a bank debit', () => {
    const body =
      'Your A/C XXXX1234 has been debited by NPR 1,250.00 on 24/12/2026 at BHATBHATENI SUPERSTORE.';
    expect(parse('NICASIA', body)?.category).toBe('Payment');
    expect(extractMerchant(body)).toBe('Bhatbhateni');
  });
});
