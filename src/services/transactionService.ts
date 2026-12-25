import {
  Linking,
  NativeModules,
  PermissionsAndroid,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {SMSMessage, Transaction} from '../types';
import {SMS_LOOKBACK_DAYS, SMS_READ_LIMIT} from '../constants';
import {parseTransactions} from './smsParser';

/** Looked up on use, so a missing native module gives a clear error instead of a crash. */
const smsModule = () => NativeModules.SMSModule;
const EXPLAINED_KEY = 'fintrack_sms_permission_explained';

/** `new`: never asked. `off`: the user said no, or turned it off in the phone's settings. */
export type SmsAccess = 'granted' | 'new' | 'off';

const READ_SMS = PermissionsAndroid.PERMISSIONS.READ_SMS;

export class TransactionService {
  private static ensureSupported() {
    if (Platform.OS !== 'android' || !smsModule()) {
      throw new Error('Reading SMS is only supported on Android.');
    }
  }

  /** Whether SMS can be read now. Never shows a prompt. */
  static async smsAccess(): Promise<SmsAccess> {
    TransactionService.ensureSupported();
    if (await PermissionsAndroid.check(READ_SMS)) {
      return 'granted';
    }
    return (await AsyncStorage.getItem(EXPLAINED_KEY)) === 'true'
      ? 'off'
      : 'new';
  }

  /** The user has read the welcome screen, which explains the SMS access. */
  static async markExplained(): Promise<void> {
    await AsyncStorage.setItem(EXPLAINED_KEY, 'true');
  }

  /**
   * Shows Android's SMS question. Call it only after the welcome screen or a tap on Turn on.
   * `blocked` means Android no longer asks, so only the phone's settings can change it.
   */
  static async requestSmsAccess(): Promise<'granted' | 'denied' | 'blocked'> {
    TransactionService.ensureSupported();
    const result = await PermissionsAndroid.request(READ_SMS);
    return result === PermissionsAndroid.RESULTS.GRANTED
      ? 'granted'
      : result === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN
      ? 'blocked'
      : 'denied';
  }

  static openSettings(): Promise<void> {
    return Linking.openSettings();
  }

  /** Reads SMS from the last SMS_LOOKBACK_DAYS days. */
  static async fetchSMSMessages(): Promise<SMSMessage[]> {
    const since = Date.now() - SMS_LOOKBACK_DAYS * 24 * 60 * 60 * 1000;
    return smsModule().getMessages(since, SMS_READ_LIMIT);
  }

  static parseTransactions(messages: SMSMessage[]): Transaction[] {
    return parseTransactions(messages);
  }

  static async getTransactions(): Promise<Transaction[]> {
    const messages = await TransactionService.fetchSMSMessages();
    return parseTransactions(messages);
  }
}
