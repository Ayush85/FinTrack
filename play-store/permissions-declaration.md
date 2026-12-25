# SMS permission declaration (Play Console → App content → Sensitive permissions)

Play only allows `READ_SMS` for apps that are not the default SMS app when the use fits one of
its listed exceptions. FinTrack fits **"SMS-based money management"** (apps that track and
manage budgets). That exception covers `READ_SMS`, which is the only SMS permission FinTrack
requests. `RECEIVE_SMS` was removed in version 1.1.0 because the app never used it.

## Answers for the form

**Which permissions does your app request?**
READ_SMS

**What is the core functionality of your app?**
SMS-based money management

**Describe how your app uses the permission (paste this):**

> FinTrack is a personal expense tracker. Its only feature is building a spending summary from
> the transaction alerts that banks, wallets (eSewa, Khalti) and telecoms send by SMS. When the
> user opens the app, it reads SMS in the inbox from the last 400 days, skips messages from
> personal phone numbers and one-time passwords, and extracts the amount, direction and type of
> each transaction. It then shows today, week and month totals and a list of transactions.
> All processing happens on the device. The app does not request the INTERNET permission, so no
> SMS content or transaction data leaves the device, and nothing is shared with anyone. In our
> market (Nepal) banks and wallets do not offer a public API for personal transaction history,
> so SMS alerts are the only way to track spending automatically.

**Is the permission needed for the app's core functionality?**
Yes. Without SMS access the app finds nothing on its own. It then offers a button to turn the
access on, and typing entries by hand.

**Video (if the form asks for one)**
Record a short screen recording, 30 to 60 seconds, on a real phone: open FinTrack, show the
welcome screen, tap Allow SMS, allow SMS access, and show the totals and transaction list.
Upload it unlisted to YouTube or Google Drive and paste the link.

## Prominent disclosure (already in the app)

Before the system permission prompt, FinTrack shows a full screen:

> **Your bank texts, sorted**
> FinTrack reads bank and wallet SMS and lists what you spent. They never leave this phone.

with **Allow SMS** and **Add by hand instead** buttons. The system prompt appears only after
Allow SMS.
