import {NativeModules, PermissionsAndroid, Alert} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {Transaction, SMSMessage} from '../types';
import {TRANSACTION_CATEGORIES, TRANSACTION_TYPES} from '../constants';

const {SMSModule} = NativeModules;

/**
 * Service class for handling SMS permissions and transaction parsing
 * Logic updated to match Python SMS Labeler implementation
 */
export class TransactionService {
  /**
   * Requests SMS permission from the user with mandatory in-app explanation
   */
  static async requestSMSPermission(): Promise<boolean> {
    try {
      const alreadyGranted = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.READ_SMS,
      );
      if (alreadyGranted) {
        try {
          await AsyncStorage.setItem('fintrack_sms_permission_explained', 'true');
        } catch (e) {}
        return true;
      }
    } catch (err) {
      console.warn('Permission check failed:', err);
    }

    const explained = await AsyncStorage.getItem('fintrack_sms_permission_explained');
    if (explained === 'true') {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.READ_SMS,
        {
          title: 'SMS Permission',
          message: 'FinTrack needs access to your SMS to track expenses.',
          buttonPositive: 'OK',
        },
      );
      return granted === PermissionsAndroid.RESULTS.GRANTED;
    }

    return new Promise<boolean>(resolve => {
      Alert.alert(
        'Why we need SMS access',
        'FinTrack reads only financial SMS to detect expenses. Personal messages are never stored or shared.',
        [
          { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
          {
            text: 'Continue',
            onPress: async () => {
              try {
                const granted = await PermissionsAndroid.request(
                  PermissionsAndroid.PERMISSIONS.READ_SMS,
                  {
                    title: 'SMS Permission',
                    message: 'FinTrack needs access to your SMS to track expenses.',
                    buttonPositive: 'OK',
                  },
                );
                if (granted === PermissionsAndroid.RESULTS.GRANTED) {
                  await AsyncStorage.setItem('fintrack_sms_permission_explained', 'true');
                  resolve(true);
                } else {
                  Alert.alert('Permission Denied', 'FinTrack cannot read SMS without permission.');
                  resolve(false);
                }
              } catch (err) {
                resolve(false);
              }
            },
          },
        ],
        {cancelable: false},
      );
    });
  }

  /**
   * Fetches SMS messages from the device
   */
  static async fetchSMSMessages(): Promise<SMSMessage[]> {
    try {
      const messages: SMSMessage[] = await SMSModule.getMessages();
      console.log(`Fetched ${messages.length} SMS messages`);
      return messages;
    } catch (error) {
      console.error('Error fetching SMS:', error);
      throw new Error('Failed to fetch SMS messages');
    }
  }

  /**
   * Python-style Amount Extraction helper
   */
  private static extractAmount(text: string): number | null {
    const amountPatterns = [
      /of\s*([\d,]+\.\d{2})/i,
      /NPR\s*([\d,]+\.\d{2})/i,
      /Amount[: ]\s*([\d,]+\.?[\d]*)/i,
      /Amount\s*[:]?\s*([\d,]+\.\d{2})/i,
      /Amount:\s*([\d,]+)/i,
    ];

    for (const p of amountPatterns) {
      const match = text.match(p);
      if (match) {
        const raw = match[1].replace(/,/g, '');
        return parseFloat(raw);
      }
    }
    // Fallback: look for a bare number with decimal
    const fallback = text.match(/([\d,]+\.\d{2})/);
    if (fallback) {
      return parseFloat(fallback[1].replace(/,/g, ''));
    }
    return null;
  }

  /**
   * Main Parsing Logic: Matches Python classification logic
   */
  static parseTransactions(messages: SMSMessage[]): Transaction[] {
    return messages
      .map(msg => {
        const body = msg.body || '';
        const address = msg.address || '';
        const tl = body.toLowerCase();

        // 1. Python Check: If sender address is digits-only, treat as non-transactional
        if (address && /^\d+$/.test(address)) {
          return null;
        }

        // 2. Python detect_platform logic
        let platform = "";
        if (/esewa/i.test(body)) platform = "Esewa";
        else if (/khalti/i.test(body)) platform = "Khalti";
        else if (/NMB/i.test(address) || /\bnmb\b/i.test(tl)) platform = "NMB";
        else if (/NABIL/i.test(address) || /nabil|nbank/i.test(tl)) platform = "Nabil";
        else if (address === "1415" || /ntc|nt prepaid|topup|telecom|nepal telecom/i.test(body)) platform = "NT";

        // 3. Python detect_type logic
        let tx_type_label = "";
        if (/wallet load|load wallet|load for/i.test(tl)) {
          tx_type_label = "wallet_load";
        } else if (/fund transfer|to A\/C/i.test(body)) {
          tx_type_label = "fund_transfer";
        } else if (/withdrawn by|atm wdl|cash wd/i.test(tl)) {
          tx_type_label = "bank_withdrawal";
        } else if (/deposited by|has been deposited|deposited/i.test(tl)) {
          tx_type_label = "bank_deposit";
        } else if (/topup|top up|prepaid/i.test(tl)) {
          tx_type_label = "prepaid_topup";
        } else if (/ecom pur|payment successful|payment to/i.test(tl)) {
          tx_type_label = "bank_withdrawal";
        }

        const amount = TransactionService.extractAmount(body);

        // Fallback from Python: if platform is wallet and amount exists
        if (!tx_type_label && (platform === "Esewa" || platform === "Khalti") && amount !== null) {
          tx_type_label = "wallet_load";
        }

        // Only proceed if it's classified as transactional
        if (!tx_type_label || amount === null) {
          return null;
        }

        // 4. CR/DR Detection (CR = Credit, DR = Debit)
        let type: 'Credit' | 'Debit' | 'Recharge' = TRANSACTION_TYPES.DEBIT;
        
        // Python-style check for deposit/credit status
        const isCredit = tx_type_label === "bank_deposit" || 
                         /credited|deposited|received|cr\.|cr:|refund/i.test(tl);

        if (tx_type_label === "prepaid_topup") {
          type = TRANSACTION_TYPES.RECHARGE;
        } else if (isCredit) {
          type = TRANSACTION_TYPES.CREDIT; // CR
        } else {
          type = TRANSACTION_TYPES.DEBIT;  // DR
        }

        return {
          type,
          amount,
          category:tx_type_label,
          message: body,
          address: address,
          platform: platform,
          date: msg.date ? new Date(Number(msg.date)) : new Date(),
        } as Transaction;
      })
      .filter((txn): txn is Transaction => txn !== null);
  }

  /**
   * Main method called by UI
   */
  static async getTransactions(): Promise<Transaction[]> {
    // Note: Always use class name for static methods to avoid 'undefined' context errors
    const hasPermission = await TransactionService.requestSMSPermission();

    if (!hasPermission) {
      throw new Error('SMS permission denied');
    }

    const messages = await TransactionService.fetchSMSMessages();
    return TransactionService.parseTransactions(messages);
  }
}