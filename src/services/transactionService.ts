import {Alert, Linking, NativeModules, PermissionsAndroid, Platform} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {SMSMessage, Transaction} from '../types';
import {SMS_LOOKBACK_DAYS, SMS_READ_LIMIT} from '../constants';
import {parseTransactions} from './smsParser';

/** Looked up on use, so a missing native module gives a clear error instead of a crash. */
const smsModule = () => NativeModules.SMSModule;
const EXPLAINED_KEY = 'fintrack_sms_permission_explained';

export class SmsPermissionError extends Error {
  constructor(public readonly blocked: boolean) {
    super(
      blocked
        ? 'SMS access is turned off for FinTrack. Turn it on in Settings to track transactions.'
        : 'FinTrack needs SMS access to find your transactions.',
    );
    this.name = 'SmsPermissionError';
  }
}

const RATIONALE = {
  title: 'Allow SMS access',
  message:
    'FinTrack reads bank and wallet SMS on this phone to find your transactions. ' +
    'Messages stay on your phone and are never uploaded.',
  buttonPositive: 'Continue',
  buttonNegative: 'Not now',
};

/** Shows the in-app explanation once, before the system prompt. */
const showExplanation = () =>
  new Promise<boolean>(resolve => {
    Alert.alert(
      RATIONALE.title,
      RATIONALE.message,
      [
        {text: RATIONALE.buttonNegative, style: 'cancel', onPress: () => resolve(false)},
        {text: RATIONALE.buttonPositive, onPress: () => resolve(true)},
      ],
      {cancelable: false},
    );
  });

export class TransactionService {
  /** Asks for READ_SMS. Returns true when granted; throws SmsPermissionError otherwise. */
  static async ensureSMSPermission(): Promise<void> {
    if (Platform.OS !== 'android' || !smsModule()) {
      throw new Error('Reading SMS is only supported on Android.');
    }
    const perm = PermissionsAndroid.PERMISSIONS.READ_SMS;
    if (await PermissionsAndroid.check(perm)) {
      return;
    }

    const explained = (await AsyncStorage.getItem(EXPLAINED_KEY)) === 'true';
    if (!explained) {
      const ok = await showExplanation();
      if (!ok) {
        throw new SmsPermissionError(false);
      }
      await AsyncStorage.setItem(EXPLAINED_KEY, 'true');
    }

    const result = await PermissionsAndroid.request(perm, RATIONALE);
    if (result === PermissionsAndroid.RESULTS.GRANTED) {
      return;
    }
    throw new SmsPermissionError(result === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN);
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
    await TransactionService.ensureSMSPermission();
    const messages = await TransactionService.fetchSMSMessages();
    return parseTransactions(messages);
  }
}
