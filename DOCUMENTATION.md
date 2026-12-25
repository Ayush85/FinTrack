# FinTrack - Project Documentation

This document provides a comprehensive technical overview of the FinTrack mobile application, its architecture, and its core logic. This serves as a blueprint for extending the project or building a companion web/marketing site.

---

## 1. Project Overview
**FinTrack** is an automated personal finance management app built with React Native. It eliminates the need for manual expense entry by scanning and parsing transaction SMS alerts from banks and digital wallets (eSewa, Khalti, etc.) specifically tailored for the Nepali market.

### Core Value Proposition
- **Zero Effort**: Automatic tracking via SMS.
- **Privacy First**: All processing and storage happen locally on the device.
- **Insights**: Provides Daily, Weekly, and Monthly spending/earning summaries.

---

## 2. Technical Stack
- **Framework**: React Native (0.89.1, New Architecture)
- **Language**: TypeScript (Primary), Kotlin (Native Android Bridge)
- **Styling**: React Native StyleSheet with light and dark palettes in `src/theme.ts`.
- **Libraries**: 
    - `react-native-safe-area-context`: Keeps content clear of the system bars (edge-to-edge).
    - `@react-native-async-storage/async-storage`: Settings, the user's own entries and edits, and whether the SMS explanation was shown.
    - No icon, SVG, chart or date picker libraries: these are drawn with plain views and images.

---

## 3. Architecture & Folder Structure

```
FinTrack/
├── android/               # Native Android project & SMS Bridge (SMSModule.kt)
├── src/
│   ├── assets/            # Icons, background pictures
│   ├── components/        # UI Components (Atomic Design)
│   │   ├── ui/            # Shared pieces: Card, Row, Sheet, Button, Txt
│   ├── constants/         # Config and Enums
│   ├── hooks/             # Custom React Hooks (Business Logic separation)
│   ├── services/          # API/Native Service wrappers (SMS Parser)
│   ├── types/             # TypeScript Interfaces
│   └── utils/             # Helper functions (Date formatting, Analysis)
└── App.tsx                # Application Entry Point
```

---

## 4. Core Logic & Implementation

### A. SMS Data Extraction (The Bridge)
Located in `android/app/src/main/java/com/infoharness/fintrack/SMSModule.kt`.
It uses the Android `Telephony.Sms` content provider to query the device's inbox and return a list of messages to the JavaScript layer.

### B. Transaction Parsing Service
Located in `src/services/transactionService.ts`.
This is the "brain" of the app. It uses Regex to identify:
- **Amounts**: Detects `NPR`, `Rs.`, and `Rs` followed by numbers and commas.
- **Transaction Types**:
    - `Debit`: Patterns include "debited", "spent", "paid", "dr.", "dr:", "sent to", etc.
    - `Credit`: Patterns include "credited", "deposit", "received", "cr.", "cr:", "cash back", etc.
- **Categories**: Detects "wallet load", "recharge", "top-up", "package activated" to categorize expenses automatically.

### C. Financial Analysis Utility
Located in `src/utils/index.ts`.
The `analyzeTransactions` function iterates through parsed data to calculate summary objects for Today, Week, and Month.

---

## 5. UI & Design System

### Theme (`src/theme.ts`)
- **Palettes**: `LIGHT` and `DARK`, with the same names in both. Components read the active one with `useTheme()`; no component has its own colors.
- **Glass**: `Card` is a translucent fill with a bright edge over one still picture (`src/assets/mesh-light.jpg` and `mesh-dark.jpg`). There is no live blur, so it is cheap to draw and looks the same from Android 7 up. Shadows show from Android 9.
- **Grid**: 20 dp side margin, 16 dp card padding, 12 dp between cards, 44 dp title row, 60 dp list rows (`SPACE`, `RADIUS`, `TOP_BAR`).
- **Font**: Figtree, bundled in `android/app/src/main/assets/fonts` (license in `src/assets/Figtree-LICENSE.txt`). Use the `Txt` component, which picks the file for each weight.
- **Icons**: white PNGs in `src/assets/icons`, colored by the `Icon` component.

### Screens
`src/screens/FinTrack.tsx` holds the four tabs, the add screen and the edit panel. The dates on Home (day, week, month or a picked range) are worked out in `src/services/period.ts`.

---

## 6. Google Play Data Safety (Reference)
When filling out the Play Store Data Safety form, use these values based on the app's architecture:

- **Is data collected?**: No (Technically, data stays on-device. If you prefer to be "Extra Transparent," select Yes for Financial Info/SMS and mark it as "Not Shared").
- **Is data shared?**: No (Absolutely no third-party transmission).
- **Data Types to declare (if opting for transparency)**:
    - **Financial info**: "Other financial info" (Transaction history).
    - **Messages**: "SMS messages" (Parsed locally).
- **Processing**: All data processing is local.

---

## 7. App Icon Maintenance
The icon is an adaptive icon in `android/app/src/main/res/mipmap-*`: `ic_launcher_background` (soft colors), `ic_launcher_foreground` (glass tile with the arrow) and `ic_launcher_monochrome` (for themed icons), with `ic_launcher` and `ic_launcher_round` for Android 7. Replace them together, along with `play-store/graphics`.

---

## 8. Deployment Checklist
- **Package Name**: `com.infoharness.fintrack`
- **Build Command**: `cd android && ./gradlew bundleRelease`
- **Signing**: Requires `fintrack.keystore` defined in `gradle.properties`.
- **Permissions**: `READ_SMS` (Requires Permissions Declaration in Play Console).
