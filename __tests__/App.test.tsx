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
    expect.arrayContaining(['Spent', 'Received', '120', 'Today']),
  );
  // Home stays simple: no search box there; the tabs reach the rest.
  expect(texts()).toEqual(
    expect.arrayContaining(['Home', 'Transactions', 'Insights', 'Settings']),
  );
  expect(
    tree.root.findAllByProps({accessibilityLabel: 'Search transactions'}),
  ).toHaveLength(0);
});

test('every tab opens', async () => {
  await open();
  await press('Transactions');
  expect(texts()).toContain('All dates');
  await press('Insights');
  expect(texts()).toEqual(
    expect.arrayContaining(['Where it went', 'Last 6 months', 'Accounts']),
  );
  await press('Settings');
  expect(texts()).toEqual(expect.arrayContaining(['App lock', 'Export']));
});

test('adds a transaction by hand', async () => {
  await open();
  await press('Add a transaction');
  for (const key of ['4', '5', '0']) {
    await press(key);
  }
  await press('Save');
  expect(texts()).toEqual(
    expect.arrayContaining(['Cash spend', 'Cash, added by you', '570']),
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
