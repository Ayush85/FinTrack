/**
 * @format
 */

import React from 'react';
import {NativeModules, PermissionsAndroid, Platform, Text} from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import App from '../App';

jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);

beforeAll(() => {
  // FinTrack reads SMS, so it only works on Android.
  Object.defineProperty(Platform, 'OS', {get: () => 'android'});
  NativeModules.SMSModule = {
    getMessages: jest
      .fn()
      .mockResolvedValue([
        {
          address: 'NABIL',
          body: 'A/c debited NPR 120.00 for purchase',
          date: Date.now(),
        },
      ]),
  };
  jest.spyOn(PermissionsAndroid, 'check').mockResolvedValue(true);
});

test('renders transactions read from SMS', async () => {
  let tree: ReactTestRenderer.ReactTestRenderer | undefined;
  await ReactTestRenderer.act(async () => {
    tree = ReactTestRenderer.create(<App />);
  });
  const texts = tree!.root
    .findAllByType(Text)
    .map(node => [node.props.children].flat().join(''));
  expect(texts).toContain('NPR 120.00');
  // Home stays simple: no search box there; the tabs reach the rest.
  expect(texts).toEqual(
    expect.arrayContaining(['Home', 'Transactions', 'Settings']),
  );
  expect(
    tree!.root.findAllByProps({accessibilityLabel: 'Search transactions'}),
  ).toHaveLength(0);
});
