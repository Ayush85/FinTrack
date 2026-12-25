import React, {useState} from 'react';
import {Alert, Share} from 'react-native';
import {TransactionService} from '../services/transactionService';
import {buildExportRows, toCsv} from '../services/smsExport';
import {Button} from './ui/Button';

/**
 * Debug builds only (rendered behind __DEV__). Exports bank and wallet SMS, with names and
 * numbers masked, as a CSV for labelling. The CSV goes only where the user sends it from the
 * share sheet; the app never uploads it.
 */
export const DebugSmsExport: React.FC = () => {
  const [busy, setBusy] = useState(false);

  const exportSms = async () => {
    setBusy(true);
    try {
      if ((await TransactionService.requestSmsAccess()) !== 'granted') {
        return;
      }
      const rows = buildExportRows(await TransactionService.fetchSMSMessages());
      if (rows.length === 0) {
        Alert.alert('Nothing to export', 'No bank or wallet SMS were found.');
        return;
      }
      await Share.share({
        title: 'fintrack-sms-export.csv',
        message: toCsv(rows),
      });
    } catch (e) {
      Alert.alert('Export failed', e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button
      kind="text"
      disabled={busy}
      label={busy ? 'Exporting…' : 'Export SMS for labelling (debug)'}
      onPress={exportSms}
    />
  );
};
