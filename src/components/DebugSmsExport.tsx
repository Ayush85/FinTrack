import React, {useState} from 'react';
import {Alert, NativeModules} from 'react-native';
import {TransactionService} from '../services/transactionService';
import {ExportEdit, buildExportRows, toCsv} from '../services/smsExport';
import {NOT_A_TRANSACTION, loadUserData} from '../services/userData';
import {classifySms} from '../services/classifier';
import {Button} from './ui/Button';

/**
 * Debug and labelling builds only. Exports bank and wallet SMS, with names and numbers masked,
 * as a CSV with the answers pre-filled, for labelling. The file goes only where the user sends
 * it from the share sheet; the app never uploads it.
 */
export const DebugSmsExport: React.FC = () => {
  const [busy, setBusy] = useState(false);

  const exportSms = async () => {
    setBusy(true);
    try {
      if ((await TransactionService.requestSmsAccess()) !== 'granted') {
        return;
      }
      const data = await loadUserData();
      const edits: Record<string, ExportEdit> = {};
      for (const [id, e] of Object.entries(data.edits)) {
        edits[id] = {
          label: e.hidden ? NOT_A_TRANSACTION : e.category,
          type: e.type,
          amount: e.amount,
        };
      }
      const rows = buildExportRows(await TransactionService.fetchSMSMessages(), {
        classify: classifySms,
        edits,
      });
      if (rows.length === 0) {
        Alert.alert('Nothing to export', 'No bank or wallet SMS were found.');
        return;
      }
      await NativeModules.ExportModule.shareText(
        'fintrack-sms-labelling.csv',
        'text/csv',
        toCsv(rows),
      );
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
      label={busy ? 'Exporting…' : 'Export SMS for labelling'}
      onPress={exportSms}
    />
  );
};
