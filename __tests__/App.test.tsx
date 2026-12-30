/**
 * @format
 */

import React from 'react';
import {NativeModules, PermissionsAndroid, Platform, Text} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ReactTestRenderer from 'react-test-renderer';
import App from '../App';

jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);

const {act} = ReactTestRenderer;
let tree: ReactTestRenderer.ReactTestRenderer;

const texts = () =>
  tree.root
    .findAllByType(Text)
    .map(node => [node.props.children].flat(9).join(''));
/** Presses the first thing with this label, by its text or its accessibility label. */
const press = async (label: string) => {
  const target = tree.root.findAll(
    node =>
      typeof node.props.onPress === 'function' &&
      (node.props.accessibilityLabel === label ||
        node
          .findAllByType(Text)
          .some(x => [x.props.children].flat(9).join('') === label)),
  );
  // The innermost match is the button itself, not something around it.
  await act(async () => target[target.length - 1].props.onPress());
};
const open = async () => {
  await act(async () => {
    tree = ReactTestRenderer.create(<App />);
  });
};

beforeAll(() => {
  // FinTrack reads SMS, so it only works on Android.
  Object.defineProperty(Platform, 'OS', {get: () => 'android'});
  NativeModules.SMSModule = {
    getMessages: jest.fn().mockResolvedValue([
      {
        address: 'NABIL',
        body: 'A/c debited NPR 120.00 for purchase',
        date: Date.now(),
      },
    ]),
  };
});

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.spyOn(PermissionsAndroid, 'check').mockResolvedValue(true);
});

afterEach(async () => {
  await act(async () => tree.unmount());
  jest.restoreAllMocks();
});

test('renders transactions read from SMS', async () => {
  await open();
  expect(texts()).toEqual(
    expect.arrayContaining(['Expense', 'Income', '−120', 'Today']),
  );
  // The SMS names nobody, so the row says what it was, never the bank or a code.
  expect(texts()).toEqual(expect.arrayContaining(['Payment', 'Nabil Bank']));
  // The bar has icons only, and still tells a screen reader each name.
  for (const tab of ['Home', 'Transactions', 'Insights', 'Settings']) {
    expect(texts()).not.toContain(tab);
    expect(
      tree.root.findAllByProps({accessibilityLabel: tab}).length,
    ).toBeGreaterThan(0);
  }
  // Home stays simple: no search box there; the tabs reach the rest.
  expect(
    tree.root.findAllByProps({accessibilityLabel: 'Search transactions'}),
  ).toHaveLength(0);
});

test('every tab opens', async () => {
  await open();
  await press('Transactions');
  expect(texts()).toEqual(
    expect.arrayContaining(['Transactions', 'All dates']),
  );
  await press('Insights');
  expect(texts()).toEqual(
    expect.arrayContaining(['Where it went', 'Last 6 months', 'Accounts']),
  );
  await press('Settings');
  expect(texts()).toEqual(expect.arrayContaining(['App lock', 'Export']));
});

test('shows only income or only expenses', async () => {
  await open();
  await press('Income Rs 0');
  expect(texts()).toEqual(
    expect.arrayContaining(['Only income', 'No income for these dates.']),
  );
  await press('Show all');
  expect(texts()).toContain('−120');
  await press('Expense Rs 120');
  expect(texts()).toEqual(expect.arrayContaining(['Only expenses', '−120']));
});

test('a category opens the payments inside it', async () => {
  await open();
  await press('Insights');
  await press('100% of spending');
  expect(texts()).toEqual(
    expect.arrayContaining(['Set a budget', 'Today, Nabil Bank', '−120']),
  );
});

test('an account in Insights opens its transactions', async () => {
  await open();
  await press('Insights');
  await press('Nabil Bank');
  expect(texts()).toEqual(
    expect.arrayContaining(['Transactions', 'Nabil Bank', '−120']),
  );
  expect(texts()).not.toContain('All dates');
});

test('adds a transaction by hand', async () => {
  await open();
  await press('Add a transaction');
  for (const key of ['4', '5', '0']) {
    await press(key);
  }
  await press('Save expense');
  expect(texts()).toEqual(
    expect.arrayContaining(['−450', 'Cash', '570', '−570']),
  );
});

test('explains SMS access before Android asks for it', async () => {
  (PermissionsAndroid.check as jest.Mock).mockResolvedValue(false);
  const request = jest
    .spyOn(PermissionsAndroid, 'request')
    .mockResolvedValue('denied');
  await open();
  expect(texts()).toContain('Your bank texts, sorted');
  expect(request).not.toHaveBeenCalled();
  await press('Allow SMS');
  expect(request).toHaveBeenCalledTimes(1);
  expect(texts()).toEqual(expect.arrayContaining(['SMS is off', 'Turn on']));
});

test('other currencies are listed in their own currency and stay out of the totals', async () => {
  const sms = (address: string, body: string) => ({address, body, date: Date.now()});
  NativeModules.SMSModule.getMessages.mockResolvedValueOnce([
    sms('NABIL', 'A/c debited NPR 120.00 for purchase'),
    sms('NABIL', 'Card XX1234 used for USD 12.99 at NOTION on 20-12-2026'),
    sms('VM-HDFCBK-S', 'Rs.500.00 debited from A/c XX1234 at SWIGGY'),
  ]);
  await open();
  expect(texts()).toEqual(
    expect.arrayContaining(['120', '−120', '−$12.99', '−₹500', 'Also −₹500, −$12.99']),
  );
  await press('Insights');
  expect(texts()).toEqual(expect.arrayContaining(['Other currencies', '100% of spending']));
  await press('US dollars');
  expect(texts()).toEqual(expect.arrayContaining(['Only US dollars', '−$12.99']));
  expect(texts()).not.toContain('−₹500');
  await press('Show all');
  expect(texts()).toContain('−₹500');
});
