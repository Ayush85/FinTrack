import {DateTimePickerAndroid} from '@react-native-community/datetimepicker';

/** Opens the system date picker. Calls onPick only when the user picks a date. */
export const pickDate = (
  value: Date,
  onPick: (date: Date) => void,
  maximumDate?: Date,
) =>
  DateTimePickerAndroid.open({
    value,
    mode: 'date',
    maximumDate,
    onChange: (event, date) => {
      if (event.type === 'set' && date) {
        onPick(date);
      }
    },
  });
