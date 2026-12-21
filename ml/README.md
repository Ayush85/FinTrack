# On-device SMS classifier: phase 0

Goal: a small model on the phone decides what kind of transaction an SMS is. The rules in
`src/services/smsParser.ts` keep finding the amount and platform, and take over when the model
is unsure. Plan and comparison: the "FinTrack on-device SMS classifier" doc.

**SMS data never goes in this repo.** Keep exports in `ml/data/` (ignored by git), on your laptop
or in private Drive.

## Labels

Fill in the `label` column with one of these, spelled exactly:

| label | Use for |
| --- | --- |
| Wallet Load | Money loaded into eSewa, Khalti or another wallet |
| Fund Transfer | Money sent to or received from another account or wallet |
| Withdrawal | ATM or cash withdrawal, or a plain "debited" with no merchant |
| Deposit | Money credited to your account (salary, cash deposit, plain "credited") |
| Mobile Recharge | Prepaid top-up or recharge |
| Payment | Purchase or bill payment to a merchant, including refunds of one |
| Not a transaction | Promotions, balance alerts, failed or declined transactions, reminders |

Fill in `type` for every transaction: `Debit` (money out), `Credit` (money in) or `Recharge`.
Fill in `amount` only when the rule amount is wrong or empty, so we can score it.

## Accuracy target

The model ships only if, on SMS from senders it never saw in training:

| Measure | Target |
| --- | --- |
| Label macro-F1 | 0.97 or higher |
| `Not a transaction` precision | 0.99 or higher (a promo must not become spending) |
| Type correct on transactions | 0.98 or higher |
| Better than the rules | on every measure above |

## Export 200 SMS (debug build only)

1. Connect the phone with USB debugging on, then run `npm start` and `npm run android`.
2. On the home screen, tap **Export SMS for labelling (debug)**. Release builds don't have it.
3. Choose where to save the CSV in the share sheet, for example Drive or Files.
4. Open it in Google Sheets. Check a few rows for names or numbers the masking missed, and
   delete any you'd rather not keep.
5. Label 200 rows (a mix of senders), then download as CSV into `ml/data/labelled.csv`.

What the export does: keeps only bank, wallet and service senders (no personal numbers),
drops OTPs, masks names, account and phone numbers, reference ids and emails, keeps amounts
and the day, and caps at the newest 1,500 messages. The `rule_*` columns show what today's
parser decided, so most rows only need a check.

## Score the current rules

```
node scripts/score-rules.mjs ml/data/labelled.csv
```

It prints precision, recall and F1 per label, macro-F1, and how often the type and amount
were right. This is the baseline the model has to beat.
