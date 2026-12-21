import React from 'react';
import {View, Text, Image, StyleSheet} from 'react-native';
import {COLORS} from '../constants';

export const Header: React.FC = () => (
  <View style={styles.headerContainer}>
    <View style={styles.currencyPill}>
      <Text style={styles.headerText}>NPR</Text>
    </View>
    <Image
      source={require('../assets/logo.png')}
      style={styles.logo}
      resizeMode="contain"
      accessibilityLabel="FinTrack"
    />
  </View>
);

const styles = StyleSheet.create({
  headerContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingTop: 24,
    paddingBottom: 24,
    paddingHorizontal: 24,
  },
  currencyPill: {
    backgroundColor: COLORS.BACKGROUND.HEADER,
    borderRadius: 20,
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  headerText: {
    color: COLORS.TEXT.PRIMARY,
    fontSize: 18,
    fontWeight: 'bold',
  },
  logo: {
    width: 52,
    height: 52,
  },
});
