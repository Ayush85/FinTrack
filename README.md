# FinTrack

FinTrack is a React Native application designed to help users track their expenses and income by analyzing SMS messages. It automatically parses transaction alerts from banks and wallets, categorizes them, and provides real-time financial insights.

## Features

- **Automated SMS Tracking**: Reads and parses SMS messages to identify financial transactions.
- **Transaction Categorization**: Automatically detects Wallet Loads, Mobile Recharges, Deposits, and Withdrawals.
- **Real-time Analysis**: Provides daily, weekly, and monthly spending and earning summaries.
- **Advanced Filtering**: Filter transaction history by date ranges (Today, Week, Month) and transaction types (Debit, Credit).
- **Clean UI**: Modern dashboard with gradient backgrounds and clear statistical cards.

---

## Getting Started

### Prerequisites

- **Node.js** 22.11 or newer
- **JDK** 17 or newer
- **Android Studio** with **Android SDK Platform 37** (Android 17) and Build Tools 37.0.0
- iOS is not supported: iOS does not let apps read SMS.

### Supported Android versions

| | Android | API level |
|---|---|---|
| Oldest that runs the app | Android 7.0 | 24 (`minSdkVersion`) |
| Built and targeted for | Android 17 | 37 (`compileSdk` / `targetSdk`) |

On Android 17 and later, Android hides SMS that contain a one-time password (OTP) from apps
that target API 37 for about 3 hours. FinTrack skips OTP messages anyway, so ordinary
transaction alerts appear as soon as they arrive.

### Installation

1. Clone the repository:
   ```sh
   git clone <repository-url>
   cd FinTrack
   ```

2. Install dependencies:
   ```sh
   npm install
   ```


---

## Running the Application

1. **Start Metro**:
   ```sh
   npm start
   ```

2. **Run on Android**:
   ```sh
   npm run android
   ```

3. **Checks**:
   ```sh
   npm run lint && npm run typecheck && npm test
   ```

---

## Project Structure

The project follows a modular React Native structure:

- **`src/components/`**: UI components, one file for each screen or panel; shared pieces (Card, Row, Sheet, Button) in `ui/`.
- **`src/hooks/`**: Custom React hooks (`useTransactions`, `useFilters`) for state management.
- **`src/services/`**: SMS permission and reading (`transactionService.ts`) and pure SMS parsing (`smsParser.ts`).
- **`src/screens/`**: Main application screens (`FinTrack.tsx`).
- **`src/utils/`**: Helper functions for formatting and data analysis.
- **`src/types/`**: TypeScript interfaces and types.
- **`src/constants/`**: Application constants.
- **`android/app/src/main/java/com/infoharness/fintrack/SMSModule.kt`**: Native Android module for reading SMS.

---

## Key Functionalities

### 1. SMS Data Extraction (Native)
The `SMSModule.kt` bridge allows the application to query the Android Telephony provider for SMS messages directly from JavaScript.

### 2. Transaction Parsing
Located in `src/services/smsParser.ts`, the app uses regex patterns to identify:
- **Currency**: Nepali rupees (`NPR`, `Rs`, `रु`) make up every total, budget and chart. An SMS that gives only another currency (`INR`, `USD`, `EUR` and others) is listed in that currency and never added to them. `Rs` means Indian rupees only when the sender has India's official form, such as `VM-HDFCBK-S`.
- **Privacy**: Skips messages from personal phone numbers and OTP messages.
- **Types**: Identifies 'Debit', 'Credit', and 'Recharge'.
- **Categories**: Detects specific keywords for Wallet Loads and Mobile Recharges.

### 3. Financial Analysis
The logic in `src/utils/index.ts` calculates totals for different timeframes:
```tsx
export const analyzeTransactions = (transactions: Transaction[]) => {
  // Returns spending/earning totals for Today, Week, and Month
};
```

---

## Permissions

### Android
The app requires `READ_SMS` permission. This is handled at runtime by `useTransactions`: a welcome screen explains it first, Android asks only after a tap on Allow SMS, and a notice on Home offers to turn it back on. Release builds request no other permission (not even `INTERNET`):
```xml
<uses-permission android:name="android.permission.READ_SMS" />
```

---

## Release signing

See [android/README_SIGNING.md](android/README_SIGNING.md). Never commit a keystore or passwords.

---

## Contributing

1. Fork the project.
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`).
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`).
4. Push to the branch (`git push origin feature/AmazingFeature`).
5. Open a Pull Request.

---

## License

Distributed under the MIT License.
