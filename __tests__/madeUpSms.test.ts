import {MADE_UP_SMS, NOT_A_TRANSACTION} from '../ml/synthetic/madeUpSms';
import {extractMoney, indianSenderName, parseMessage} from '../src/services/smsParser';
import {extractAccount, extractMerchant, isNotAName} from '../src/services/enrich';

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

describe('other currencies', () => {
  it.each([
    [
      'NABIL',
      'Your Nabil Debit Card XX1234 has been used for USD 1.38 at ORACLE SINGAPORE on 20-12-2026. Avl Bal NPR 20,000.00',
      1.38,
      'USD',
      'Debit',
    ],
    ['HDFC', 'INR 500.00 debited from A/c XX1234 at SWIGGY', 500, 'INR', 'Debit'],
    ['BANK', 'Card XX1234 used for US$ 12.99 at SHOP. Available limit NPR 50,000.00', 12.99, 'USD', 'Debit'],
    ['BANK', 'Paid S$ 4.50 to KOPI HOUSE', 4.5, 'SGD', 'Debit'],
    ['BANK', '1,250.00 INR has been credited to your A/C 1234', 1250, 'INR', 'Credit'],
    ['BANK', '₹99.00 paid to CHAI POINT', 99, 'INR', 'Debit'],
    ['BANK', 'A/C 1234 USD 10.00 debited at SHOP', 10, 'USD', 'Debit'],
  ])('%s: %s', (address, body, amount, currency, type) => {
    expect(parse(address, body)).toMatchObject({amount, currency, type});
  });

  it('counts the Nepali rupee amount when the SMS gives one', () => {
    expect(extractMoney('Card used for USD 10.00 (NPR 1,350.00) at NETFLIX.COM')).toEqual({
      amount: 1350,
    });
  });

  it('skips a currency it cannot name, as before', () => {
    expect(parse('BANK', 'Paid NZ$ 10.00 to SHOP')).toBeNull();
  });

  it('keeps plain Rs as Nepali rupees unless the sender is Indian', () => {
    const body = 'Rs 500.00 debited from A/c XX1234 at SWIGGY';
    for (const address of ['NABIL', 'NMB_ALERT', 'NIC ASIA', 'HDFCBK', 'VM-HDFCBK', '1415']) {
      expect(indianSenderName(address)).toBeNull();
      expect(parse(address, body)?.currency).toBeUndefined();
    }
    expect(parse('VM-HDFCBK-S', body)).toMatchObject({amount: 500, currency: 'INR'});
  });

  it.each([
    [
      'VM-HDFCBK-S',
      'Sent Rs.20.00\nFrom HDFC Bank A/C *1234\nTo CHAI POINT\nOn 24/12/26\nRef 123456789012',
      {amount: 20, currency: 'INR', type: 'Debit'},
      'Chai Point',
      'HDFC Bank ••1234',
    ],
    [
      'JD-SBIUPI-S',
      'Dear UPI user A/C X1234 debited by 20.0 on date 24Dec26 trf to CHAI POINT Refno 123456789012',
      {amount: 20, currency: 'INR', type: 'Debit'},
      'Chai Point',
      'SBI ••1234',
    ],
    [
      'AX-ICICIT-S',
      'ICICI Bank Acct XX1234 debited for Rs 500.00 on 24-Dec-26; CHAI POINT credited. UPI:123456789012.',
      {amount: 500, currency: 'INR', type: 'Debit', category: 'Payment'},
      '',
      'ICICI Bank ••1234',
    ],
    [
      'AD-HDFCBK-T',
      'USD 12.99 spent on HDFC Bank Card x1234 at NOTION on 24-12-26. Avl Lmt: INR 45,000.00',
      {amount: 12.99, currency: 'USD', type: 'Debit'},
      'Notion',
      'HDFC Bank',
    ],
  ])('reads an Indian bank SMS from %s', (address, body, expected, merchant, account) => {
    expect(parse(address, body)).toMatchObject(expected);
    expect(extractMerchant(body)).toBe(merchant);
    expect(extractAccount(body, '', address)).toBe(account);
  });

  it('does not list a payment that is still to come', () => {
    expect(
      parse('VM-HDFCBK-S', 'Rs.199.00 will be debited from A/c XX1234 on 05-01-27 for NETFLIX'),
    ).toBeNull();
  });
});

describe('merchant names', () => {
  it('gives no name instead of the currency code', () => {
    expect(
      extractMerchant('Your A/C XXXX1234 has been debited by NPR 2,460.00 on 19/12/2026.'),
    ).toBe('');
    expect(isNotAName('Npr')).toBe(true);
    expect(extractMerchant('INR 5,000.00 credited to HDFC Bank A/c XX1234 by NEFT')).toBe('');
    expect(isNotAName('Bhatbhateni')).toBe(false);
  });

  it('finds the shop in a bank debit', () => {
    const body =
      'Your A/C XXXX1234 has been debited by NPR 1,250.00 on 24/12/2026 at BHATBHATENI SUPERSTORE.';
    expect(parse('NICASIA', body)?.category).toBe('Payment');
    expect(extractMerchant(body)).toBe('Bhatbhateni');
  });
});
