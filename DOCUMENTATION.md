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
- **Styling**: React Native StyleSheet with a central `COLORS` theme.
- **Libraries**: 
    - `react-native-safe-area-context`: Keeps content clear of the system bars (edge-to-edge).
    - `@react-native-async-storage/async-storage`: Remembers that the SMS explanation was shown.
    - Gradients use React Native's built-in `backgroundImage` style; no icon or SVG libraries.

---

## 3. Architecture & Folder Structure

```
FinTrack/
├── android/               # Native Android project & SMS Bridge (SMSModule.kt)
├── src/
│   ├── assets/            # SVG Logo and static resources
│   ├── components/        # UI Components (Atomic Design)
│   │   ├── ui/            # Reusable primitive components (Logo, etc.)
│   ├── constants/         # Centralized Theme, Config, and Enums
│   ├── hooks/             # Custom React Hooks (Business Logic separation)
│   ├── services/          # API/Native Service wrappers (SMS Parser)
│   ├── styles/            # Global styles and layout helpers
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

### Theme (`src/constants/index.ts`)
- **Primary Gradient**: `#8C8CFF` to `#D89DFF` (Modern Purple/Lavender).
- **Transaction Colors**: Green for Credit (`#43a047`), Red for Debit (`#e53935`).
- **Cards**: White with 90% opacity for a glassmorphism feel over gradients.

### Logo Implementation
The logo is implemented as a functional SVG component in `src/components/ui/Logo.tsx`. This ensures the branding is always sharp regardless of screen density.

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
To update the app icon in the future:
1. Use **Android Studio Image Asset Studio** (Right-click `android` folder -> New -> Image Asset).
2. Select `src/assets/logo.svg` as the source.
3. Set the background color to `#8C8CFF`.
4. Run `./gradlew clean` in the `android` directory before rebuilding.

---

## 8. Deployment Checklist
- **Package Name**: `com.infoharness.fintrack`
- **Build Command**: `cd android && ./gradlew bundleRelease`
- **Signing**: Requires `fintrack.keystore` defined in `gradle.properties`.
- **Permissions**: `READ_SMS` (Requires Permissions Declaration in Play Console).
