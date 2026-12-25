import {extractAccount, extractMerchant} from '../src/services/enrich';

describe('merchant and account', () => {
  it.each([
    [
      'Your A/c XXXX1234 has been debited by NPR 1,250.00 for ECOM PUR at DARAZ. Avl Bal NPR 48,320.50',
      'Nabil',
      'NABIL',
      'Daraz',
      'Nabil Bank ••1234',
    ],
    [
      'Khalti wallet load of Rs 2,000.00 successful from NMB Bank.',
      'Khalti',
      'KHALTI',
      'Nmb Bank',
      'Khalti',
    ],
    [
      'NPR 35,000.00 has been deposited to your A/c XXXX5678 by SALARY DEC.',
      'NMB',
      'NMB_ALERT',
      'Salary',
      'NMB Bank ••5678',
    ],
    [
      'Your prepaid topup of Rs 500.00 is successful. Thank you for using NT.',
      'NT',
      '1415',
      'Nepal Telecom',
      'Nepal Telecom',
    ],
    [
      'Your A/C XXXX1234 has been debited by NPR 2,460.00 on 19/12/2026. Avl Bal NPR 9,000.00',
      'Nabil',
      'NABIL',
      '',
      'Nabil Bank ••1234',
    ],
    [
      'Rs 450.00 paid to HIMALAYAN JAVA COFFEE via eSewa on 12/12',
      'Esewa',
      'eSewa',
      'Himalayan Java Coffee',
      'eSewa',
    ],
    [
      'NPR 3,000.00 transferred to RAM BAHADUR A/c 9876 ref 1234',
      'Nabil',
      'NABIL',
      'Ram Bahadur',
      'Nabil Bank ••9876',
    ],
    [
      'Rs 2,000.00 has been withdrawn from your A/c 001xxx4321',
      '',
      'GLOBALIME',
      '',
      'GLOBALIME ••4321',
    ],
  ])('%s', (body, platform, address, merchant, account) => {
    expect(extractMerchant(body, platform)).toBe(merchant);
    expect(extractAccount(body, platform, address)).toBe(account);
  });
});
