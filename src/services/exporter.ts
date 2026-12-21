import {NativeModules} from 'react-native';
import {Transaction} from '../types';
import {EXPORT_HEADER, exportRows, toCsv} from './analytics';
import {formatDate} from '../utils';

const exportModule = () => NativeModules.ExportModule;

const stamp = (now: Date) =>
  `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate(),
  ).padStart(2, '0')}`;

/** Opens the share sheet with a CSV of the transactions. */
export const exportCsv = (
  transactions: Transaction[],
  now = new Date(),
): Promise<boolean> =>
  exportModule().shareText(
    `FinTrack-${stamp(now)}.csv`,
    'text/csv',
    toCsv(transactions),
  );

/** Opens the share sheet with a PDF table of the transactions. */
export const exportPdf = (
  transactions: Transaction[],
  periodLabel: string,
  now = new Date(),
): Promise<boolean> =>
  exportModule().sharePdf(
    `FinTrack-${stamp(now)}.pdf`,
    `FinTrack transactions, ${periodLabel} (made ${formatDate(now)})`,
    [EXPORT_HEADER, ...exportRows(transactions)],
  );
