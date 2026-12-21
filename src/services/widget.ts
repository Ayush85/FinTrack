import {NativeModules} from 'react-native';
import {ExpenseAnalysis} from '../types';

/** Local date as YYYY-MM-DD, the same form the widget checks. */
export const localDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate(),
  ).padStart(2, '0')}`;

/** Hands today's and this month's spending to the home screen widget. Hidden when app lock is on. */
export const updateWidget = (
  analysis: ExpenseAnalysis,
  hidden: boolean,
  now = new Date(),
) => {
  NativeModules.WidgetModule?.update(
    localDay(now),
    analysis.today.spent,
    analysis.month.spent,
    hidden,
  );
};
