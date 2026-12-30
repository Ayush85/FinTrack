import {
  extractMoney,
  isPersonalNumber,
  parseMessage,
  parseTransactions,
} from '../src/services/smsParser';
import {SMSMessage} from '../src/types';

const at = (body: string, address = 'BANK', date = Date.now()): SMSMessage => ({
  body,
  address,
  date,
});

describe('parseTransactions', () => {
  it('parses common SMS formats into transactions', () => {
    const txns = parseTransactions([
      at('Your A/c XXXX1234 has been debited by NPR 1,250.00 on 24-12-2025. Available balance NPR 5,000.00'),
      at('Your A/c credited with Rs. 2,000.00 via NEFT. Thank you.'),
      at('Khalti wallet load of Rs 500 successful. Ref: 12345', 'KHALTI'),
      at('Recharge of Rs 299 successful for 9801234567', 'MOB'),
      at('Your OTP is 123456 for FinTrack login', 'SERVICE'),
    ]);

    expect(txns.find(t => t.message.includes('OTP'))).toBeUndefined();

    const debit = txns.find(t => t.message.includes('debited'));
    expect(debit?.amount).toBeCloseTo(1250);
    expect(debit?.type).toBe('Debit');
    expect(debit?.category).toBe('Withdrawal');

    const credit = txns.find(t => t.message.includes('credited'));
    expect(credit?.amount).toBeCloseTo(2000);
    expect(credit?.type).toBe('Credit');
    expect(credit?.category).toBe('Deposit');

    const wallet = txns.find(t => t.message.includes('Khalti'));
    expect(wallet?.amount).toBeCloseTo(500);
    expect(wallet?.category).toBe('Wallet Load');
    expect(wallet?.platform).toBe('Khalti');

    const recharge = txns.find(t => t.message.includes('Recharge'));
    expect(recharge?.amount).toBeCloseTo(299);
    expect(recharge?.type).toBe('Recharge');
    expect(recharge?.category).toBe('Mobile Recharge');
  });

  it('skips messages from personal phone numbers, but keeps short codes', () => {
    expect(parseMessage(at('Sent you NPR 500.00, deposited', '+9779801234567'))).toBeNull();
    expect(parseMessage(at('Sent you NPR 500.00, deposited', '9801234567'))).toBeNull();
    const nt = parseMessage(at('Your prepaid topup of Rs 100 is successful', '1415'));
    expect(nt?.platform).toBe('NT');
    expect(nt?.type).toBe('Recharge');
  });

  it('ignores the balance when finding the amount', () => {
    expect(extractMoney('Avl Bal NPR 9,000.00. A/c debited NPR 120.50')).toEqual({
      amount: 120.5,
    });
  });

  it('skips messages with no amount, no date or no transaction words', () => {
    expect(parseMessage(at('Your account was debited'))).toBeNull();
    expect(parseMessage({body: 'debited NPR 10.00', address: 'BANK'})).toBeNull();
    expect(parseMessage(at('Big sale! Up to NPR 500.00 off this weekend'))).toBeNull();
  });

  it('treats a debit that mentions a refund policy as a debit', () => {
    const t = parseMessage(at('NPR 300.00 debited for purchase. See refund policy.'));
    expect(t?.type).toBe('Debit');
  });

  it('gives each transaction a stable id', () => {
    const m = at('A/c debited NPR 10.00', 'NABIL', 1700000000000);
    expect(parseMessage(m)?.id).toBe(parseMessage(m)?.id);
  });
});

describe('isPersonalNumber', () => {
  it.each([
    ['+977 980-1234567', true],
    ['9801234567', true],
    ['1415', false],
    ['NABIL', false],
    ['AD-NMBBNK', false],
  ])('%s -> %s', (address, expected) => {
    expect(isPersonalNumber(address)).toBe(expected);
  });
});
