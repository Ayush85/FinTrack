/**
 * MADE-UP SMS. Every message here was written by hand to look like common Nepali bank,
 * wallet and telecom formats. None is a real SMS, and the senders are only labels.
 *
 * Use them for rule tests and to smoke-test the classifier pipeline. Accuracy measured on
 * these is NOT real accuracy: real numbers need labelled SMS exported from a phone.
 */

export interface MadeUpSms {
  address: string;
  body: string;
  /** Expected category, or 'Not a transaction'. */
  label: string;
  /** Expected type for transactions: Debit, Credit or Recharge. */
  type?: string;
  amount?: number;
}

export const NOT_A_TRANSACTION = 'Not a transaction';

export const MADE_UP_SMS: MadeUpSms[] = [
  // Card and merchant payments that say "debited".
  {
    address: 'NICASIA',
    body: 'Dear Customer, Your A/C 01XXXXXX1234 has been debited by NPR 1,250.00 on 24/12/2026 at BHATBHATENI SUPERSTORE. Avl Bal: NPR 15,320.50',
    label: 'Payment',
    type: 'Debit',
    amount: 1250,
  },
  {
    address: 'GIBL',
    body: 'Txn of NPR 850.00 done on your Debit Card XX1234 at KFC DURBARMARG on 24-12-26.',
    label: 'Payment',
    type: 'Debit',
    amount: 850,
  },
  {
    address: 'NABIL',
    body: 'Your Nabil Credit Card XX1234 has been used for NPR 4,500.00 at DARAZ on 24-12-2026.',
    label: 'Payment',
    type: 'Debit',
    amount: 4500,
  },
  {
    address: 'NMB_ALERT',
    body: 'NPR 1,299.00 ECOM PUR at DARAZ.COM.NP on card XX1234. Avl Bal NPR 8,100.00',
    label: 'Payment',
    type: 'Debit',
    amount: 1299,
  },
  {
    address: 'FONEPAY',
    body: 'Payment of Rs 450.00 to HIMALAYAN JAVA via Fonepay QR is successful.',
    label: 'Payment',
    type: 'Debit',
    amount: 450,
  },
  {
    address: 'eSewa',
    body: 'Your electricity bill payment of Rs 1,250.00 for SC No 123.456.789 is successful.',
    label: 'Payment',
    type: 'Debit',
    amount: 1250,
  },
  {
    address: 'Khalti',
    body: 'You have successfully paid Rs 250.00 to Foodmandu via Khalti.',
    label: 'Payment',
    type: 'Debit',
    amount: 250,
  },
  {
    address: 'Khalti',
    body: 'Payment of Rs 1,500.00 for WORLDLINK internet is successful via Khalti.',
    label: 'Payment',
    type: 'Debit',
    amount: 1500,
  },
  {
    address: 'SBL_ALERT',
    body: 'Rs.320 paid to CAFE MITRA via Fonepay. Bal Rs.4,200',
    label: 'Payment',
    type: 'Debit',
    amount: 320,
  },
  {
    address: 'NABIL',
    body: 'Your loan installment of NPR 8,000.00 has been debited from A/C XXXX1234.',
    label: 'Payment',
    type: 'Debit',
    amount: 8000,
  },
  // Refunds and reversals: money back from a payment.
  {
    address: 'NICASIA',
    body: 'NPR 1,499.00 has been credited to your A/c XXXX1234 as refund from DARAZ.',
    label: 'Payment',
    type: 'Credit',
    amount: 1499,
  },
  {
    address: 'GIBL',
    body: 'NPR 2,000.00 debited on 22-12-2026 has been reversed to your A/C XXXX1234.',
    label: 'Payment',
    type: 'Credit',
    amount: 2000,
  },
  // Cash withdrawals and plain debits.
  {
    address: 'NICASIA',
    body: 'Your A/c XXXX1234 is debited by NPR 5,000.00 for ATM WDL at NIC ASIA ATM KTM on 24-12-2026.',
    label: 'Withdrawal',
    type: 'Debit',
    amount: 5000,
  },
  {
    address: 'NMB_ALERT',
    body: 'Rs 10,000.00 withdrawn from A/c ##1234 at ATM on 23 Dec. Bal Rs 40,000.00',
    label: 'Withdrawal',
    type: 'Debit',
    amount: 10000,
  },
  {
    address: 'NABIL',
    body: 'A/C XXXX1234 Dr NPR 2,500.00 on 24DEC26 Bal NPR 10,000.00 -NABIL',
    label: 'Withdrawal',
    type: 'Debit',
    amount: 2500,
  },
  {
    address: 'SBL_ALERT',
    body: 'Cheque No 123456 of NPR 25,000.00 has been debited from your A/C XXXX1234.',
    label: 'Withdrawal',
    type: 'Debit',
    amount: 25000,
  },
  // Deposits.
  {
    address: 'NICASIA',
    body: 'Your A/C 0123XXXX5678 has been credited by NPR 45,000.00 on 25-12-2026. Remarks: SALARY DEC. Avl Bal NPR 60,320.50',
    label: 'Deposit',
    type: 'Credit',
    amount: 45000,
  },
  {
    address: 'GIBL',
    body: 'NPR 2,000.00 deposited to your A/C XXXX1234 by CASH DEPOSIT on 24-12-2026',
    label: 'Deposit',
    type: 'Credit',
    amount: 2000,
  },
  {
    address: 'NMB_ALERT',
    body: 'Interest of NPR 312.45 has been credited to your A/C XXXX1234.',
    label: 'Deposit',
    type: 'Credit',
    amount: 312.45,
  },
  {
    address: 'NABIL',
    body: 'Salary of NPR 55,000.00 for Dec 2026 credited to A/C XXXX1234.',
    label: 'Deposit',
    type: 'Credit',
    amount: 55000,
  },
  {
    address: 'SBL_ALERT',
    body: 'Cheque of NPR 20,000.00 deposited to your A/C XXXX1234 has been cleared.',
    label: 'Deposit',
    type: 'Credit',
    amount: 20000,
  },
  // Transfers between people and accounts.
  {
    address: 'NICASIA',
    body: 'Dear Customer, NPR 3,500.00 has been transferred from your A/C XXXX1234 to A/C XXXX9876 (RAM SHARMA) on 24/12/2026. Ref: FT2612240001',
    label: 'Fund Transfer',
    type: 'Debit',
    amount: 3500,
  },
  {
    address: 'GIBL',
    body: 'NPR 10,000.00 transferred to Global IME Bank A/C XXXX4321 via ConnectIPS. Charge NPR 2.00',
    label: 'Fund Transfer',
    type: 'Debit',
    amount: 10000,
  },
  {
    address: 'NMB_ALERT',
    body: 'Fund Transfer of NPR 7,000.00 from A/C XXXX1234 to A/C XXXX5678 successful.',
    label: 'Fund Transfer',
    type: 'Debit',
    amount: 7000,
  },
  {
    address: 'NABIL',
    body: 'Your A/C XXXX1234 has been credited by NPR 1,500.00 from SITA KC via Fonepay. Ref 2612240099',
    label: 'Fund Transfer',
    type: 'Credit',
    amount: 1500,
  },
  {
    address: 'NABIL',
    body: 'A/C XXXX1234 Cr NPR 5,000.00 on 24DEC26 by FT from XXXX5678',
    label: 'Fund Transfer',
    type: 'Credit',
    amount: 5000,
  },
  {
    address: 'SBL_ALERT',
    body: 'Your A/C XXXX1234 is credited with NPR 3,000.00 via IPS from RAM SHARMA.',
    label: 'Fund Transfer',
    type: 'Credit',
    amount: 3000,
  },
  {
    address: 'eSewa',
    body: 'Rs 1,200.00 sent to 98XXXXXX12 (Hari) successfully.',
    label: 'Fund Transfer',
    type: 'Debit',
    amount: 1200,
  },
  {
    address: 'eSewa',
    body: 'You have received Rs 800.00 from 98XXXXXX45 (Gita).',
    label: 'Fund Transfer',
    type: 'Credit',
    amount: 800,
  },
  {
    address: 'Khalti',
    body: 'You have received Rs 1,000.00 from 98XXXXXX67 in your Khalti wallet.',
    label: 'Fund Transfer',
    type: 'Credit',
    amount: 1000,
  },
  {
    address: 'IMEPAY',
    body: 'Rs 300 sent to 98XXXXXX22 successfully via IME Pay.',
    label: 'Fund Transfer',
    type: 'Debit',
    amount: 300,
  },
  // Wallet loads (kept as Debit, as the app does today).
  {
    address: 'eSewa',
    body: 'Rs 500.00 has been loaded to your eSewa wallet from NIC Asia Bank.',
    label: 'Wallet Load',
    type: 'Debit',
    amount: 500,
  },
  {
    address: 'Khalti',
    body: 'Rs 1,000 has been loaded into your Khalti wallet from Global IME Bank.',
    label: 'Wallet Load',
    type: 'Debit',
    amount: 1000,
  },
  {
    address: 'NMB_ALERT',
    body: 'NPR 2,000.00 debited from your A/C XXXX1234 for eSewa Load. Ref 2612240123',
    label: 'Wallet Load',
    type: 'Debit',
    amount: 2000,
  },
  // Mobile recharge.
  {
    address: 'eSewa',
    body: 'Your recharge of Rs 100.00 for 98XXXXXX11 is successful.',
    label: 'Mobile Recharge',
    type: 'Recharge',
    amount: 100,
  },
  {
    address: '1415',
    body: 'Dear Customer, your account has been recharged with Rs 200. Your balance is Rs 230.50',
    label: 'Mobile Recharge',
    type: 'Recharge',
    amount: 200,
  },
  {
    address: 'Ncell',
    body: 'You have successfully recharged Rs 50. Your new balance is Rs 75.20',
    label: 'Mobile Recharge',
    type: 'Recharge',
    amount: 50,
  },
  {
    address: 'NABIL',
    body: 'Your A/C ###1234 has been debited by NPR 1,000.00 on 24/12/2026 for MOBILE TOPUP 98XXXXXX11.',
    label: 'Mobile Recharge',
    type: 'Recharge',
    amount: 1000,
  },
  // Both directions named in one SMS: the first is the account holder's side.
  {
    address: 'NICASIA',
    body: 'NPR 500.00 debited from your A/C XXXX1234 and credited to A/C XXXX9876 on 24-12-2026.',
    label: 'Fund Transfer',
    type: 'Debit',
    amount: 500,
  },
  {
    address: 'eSewa',
    body: 'You have received payment of Rs 500.00 from RAM SHARMA.',
    label: 'Fund Transfer',
    type: 'Credit',
    amount: 500,
  },
  {
    address: 'GIBL',
    body: 'NPR 5,000.00 is received in your A/C XXXX1234 on 24-12-2026.',
    label: 'Deposit',
    type: 'Credit',
    amount: 5000,
  },
  // A foreign card charge that also gives the rupee amount.
  {
    address: 'NABIL',
    body: 'Your Nabil Debit Card XX1234 has been used for USD 10.00 (NPR 1,350.00) at NETFLIX.COM on 20-12-2026.',
    label: 'Payment',
    type: 'Debit',
    amount: 1350,
  },
  // Not transactions.
  {
    address: 'eSewa',
    body: 'Get 10% cashback up to Rs 100 on recharge via eSewa. T&C apply.',
    label: NOT_A_TRANSACTION,
  },
  {
    address: 'Khalti',
    body: 'Get Rs 500 credited to your wallet when you refer a friend! Hurry, offer valid till 31 Dec.',
    label: NOT_A_TRANSACTION,
  },
  {
    address: 'NICASIA',
    body: 'Your A/c XXXX1234 balance is NPR 12,450.00 as on 24-12-2026.',
    label: NOT_A_TRANSACTION,
  },
  {
    address: 'GIBL',
    body: 'Your transaction of NPR 2,000.00 at DARAZ failed. Amount will be reversed if debited.',
    label: NOT_A_TRANSACTION,
  },
  {
    address: 'NABIL',
    body: 'Transaction declined due to insufficient balance. Amount NPR 5,000.00',
    label: NOT_A_TRANSACTION,
  },
  {
    address: 'NMB_ALERT',
    body: 'Your EMI of NPR 12,500.00 is due on 30-12-2026. Please maintain sufficient balance.',
    label: NOT_A_TRANSACTION,
  },
  {
    address: 'DARAZ',
    body: 'Mega sale! Flat Rs 500 off on orders above Rs 2,999. Shop now.',
    label: NOT_A_TRANSACTION,
  },
];
