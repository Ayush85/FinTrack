# Store listing (Play Console → Grow users → Store presence → Main store listing)

## App name (max 30 characters)

FinTrack: SMS Expense Tracker

## Short description (max 80 characters)

See what you spend from bank and wallet SMS. Private, stays on your phone.

## Full description (max 4000 characters)

FinTrack turns the transaction SMS you already get from your bank and wallet into a clear
picture of your spending. No sign-up, no typing, no bank login.

How it works
• FinTrack reads the alerts your bank, eSewa, Khalti and Nepal Telecom send you.
• It finds the amount, whether money went out or came in, and what kind of transaction it was.
• You see how much you spent and received today, this week and this month.

What you get
• Today, week and month totals for money out and money in
• Your transactions grouped as deposits, withdrawals, payments, fund transfers, wallet loads
  and mobile recharges
• Filters for date and for money out or money in
• Pull down to refresh at any time

Private by design
• Everything happens on your phone. FinTrack has no internet permission, so your messages and
  transactions cannot be sent anywhere.
• Messages from personal phone numbers and one-time passwords are skipped.
• No account, no ads, no trackers.
• You can turn off SMS access at any time in your phone's settings.

Good to know
• FinTrack needs SMS access to work. It asks for it once, after explaining why.
• On Android 17 and later, Android holds back new SMS from apps for about 3 hours, so your
  latest transactions show up after that.
• Parsing is automatic and can miss or mislabel a message. Keep your bank statements for
  official records.

## Category and contact

- App category: Finance
- Tags: budgeting, expense tracker
- Contact email: [CONTACT EMAIL]
- Privacy policy URL: see play-store/README.md, step 2

## Graphics (in play-store/graphics)

| Asset | File | Play requirement |
|---|---|---|
| App icon | icon-512.png | 512 × 512 PNG |
| Feature graphic | feature-graphic-1024x500.png | 1024 × 500 PNG or JPEG, no transparency |
| Phone screenshots | Download the `screen-api-36` artifact from the latest Android workflow run, or take 2 to 8 on your phone | 2 to 8, 16:9 or 9:16, 320 to 3840 px |

## Release notes for 1.1.0 (max 500 characters)

• Works on Android 17 and still supports Android 7.0 and up
• Faster and more accurate transaction detection, including amounts without decimals
• Mobile recharges now count as money spent
• Clearer screen when SMS access is off, with a shortcut to Settings
• Stronger privacy: no internet permission, personal messages skipped
• New app icon
