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

## Export SMS from the phone

Use the labelling test APK ("FinTrack Labels"): it installs next to FinTrack and has
**Export SMS for labelling** at the bottom of Settings. No laptop build needed. To build it
yourself: `npm ci`, then `scripts/build-labelling-apk.sh`. Debug builds have the button too.

1. Open FinTrack Labels, allow SMS, go to Settings and tap **Export SMS for labelling**.
2. Save the CSV, for example to Drive, and open it in Google Sheets.
3. Rows with `check` = yes come first: the rules and the classifier disagree there. Then skim
   the rest. Fix `label`, `type` or `amount` only where they are wrong.
4. Delete any row with a name or number the masking missed.
5. Download as CSV into `ml/data/labelled.csv` (ignored by git).

The export pre-fills `label`, `type` and `amount` from your own edits in the app
(`labelled_by` = you) or from the rules (`labelled_by` = rules). It keeps only bank, wallet and
service senders (no personal numbers), drops OTPs, masks names, account and phone numbers,
reference ids and emails, keeps amounts and the day, and takes the newest 3,000 messages.

## Score the current rules

```
node scripts/score-rules.mjs ml/data/labelled.csv
```

It prints precision, recall and F1 per label, macro-F1, and how often the type and amount
were right. This is the baseline the model has to beat.

Rows you didn't look at still carry the rules' answer, which makes the rules look better than
they are. Score only rows you checked.

## Train the classifier

```
node --experimental-strip-types --import ./ml/register.mjs ml/train.ts ml/data/labelled.csv
```

It trains on your labelled SMS plus the made-up ones in `ml/synthetic/`, prints accuracy on
messages it never saw, and writes `src/services/classifier/model.json` (about 40 KB). It runs
on a laptop CPU in seconds, so no GPU or Colab is needed. Without the CSV it trains on made-up
SMS only; that model is what the app ships now, as a second opinion in the export, and its
accuracy numbers mean nothing for real SMS. The classifier takes over sorting only after a
model trained on real SMS beats the rules on the targets above.
