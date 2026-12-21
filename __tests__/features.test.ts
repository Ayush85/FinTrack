import {isInDateRange, matchesSearch, parseAmountInput} from '../src/utils';
import {shouldRelock, RELOCK_AFTER_MS} from '../src/services/appLock';
import {DARK, LIGHT, resolvePalette} from '../src/theme';
import {Transaction} from '../src/types';

const txn: Transaction = {
  id: '1',
  type: 'Debit',
  amount: 1250,
  category: 'Payment',
  message: 'ECOM PUR at DARAZ',
  address: 'NABIL',
  platform: 'Nabil Bank',
  date: new Date(2026, 11, 10, 15, 30),
  note: 'Headphones',
};

describe('search', () => {
  it.each([
    ['', true],
    ['daraz', true],
    ['DARAZ nabil', true],
    ['headphones', true],
    ['1,250', true],
    ['1250', true],
    ['payment', true],
    ['esewa', false],
    ['daraz esewa', false],
  ])('"%s" -> %s', (q, expected) => {
    expect(matchesSearch(txn, q)).toBe(expected);
  });
});

describe('date range', () => {
  const d = (day: number) => new Date(2026, 11, day);
  it('includes both whole end days', () => {
    expect(isInDateRange(txn.date, {from: d(10), to: d(10)})).toBe(true);
    expect(isInDateRange(txn.date, {from: d(11), to: null})).toBe(false);
    expect(isInDateRange(txn.date, {from: null, to: d(9)})).toBe(false);
    expect(isInDateRange(txn.date, {from: null, to: null})).toBe(true);
  });
});

describe('amount input', () => {
  it.each([
    ['1250', 1250],
    ['1,250.50', 1250.5],
    ['0', null],
    ['abc', null],
    ['12.345', null],
    ['', null],
  ])('%s -> %s', (text, expected) => {
    expect(parseAmountInput(text)).toBe(expected);
  });
});

describe('app lock', () => {
  it('locks again only after time in the background', () => {
    expect(shouldRelock(true, 0, RELOCK_AFTER_MS)).toBe(true);
    expect(shouldRelock(true, 0, RELOCK_AFTER_MS - 1)).toBe(false);
    expect(shouldRelock(false, 0, RELOCK_AFTER_MS * 2)).toBe(false);
    expect(shouldRelock(true, null, RELOCK_AFTER_MS)).toBe(false);
  });
});

describe('theme', () => {
  it('follows the phone unless the user picks one', () => {
    expect(resolvePalette('system', 'dark')).toBe(DARK);
    expect(resolvePalette('system', 'light')).toBe(LIGHT);
    expect(resolvePalette('dark', 'light')).toBe(DARK);
    expect(resolvePalette('light', 'dark')).toBe(LIGHT);
  });
});

describe('widget', () => {
  it('sends today and this month, hidden when app lock is on', () => {
    const {NativeModules} = require('react-native');
    const {updateWidget} = require('../src/services/widget');
    NativeModules.WidgetModule = {update: jest.fn()};
    const analysis = {
      today: {spent: 120, credited: 0},
      week: {spent: 300, credited: 0},
      month: {spent: 900, credited: 50},
    };
    updateWidget(analysis, true, new Date(2026, 0, 5));
    expect(NativeModules.WidgetModule.update).toHaveBeenCalledWith(
      '2026-01-05',
      120,
      900,
      true,
    );
  });
});
