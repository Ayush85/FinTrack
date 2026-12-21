import React from 'react';
import {View, Text, Image, StyleSheet} from 'react-native';
import {useThemedStyles} from '../state/settings';
import {Palette} from '../theme';

export const Header: React.FC = () => {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.headerContainer}>
      <View style={styles.pill}>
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
};

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    headerContainer: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-end',
      paddingTop: 24,
      paddingBottom: 24,
      paddingHorizontal: 24,
    },
    pill: {
      backgroundColor: c.pill,
      borderRadius: 20,
      paddingVertical: 10,
      paddingHorizontal: 16,
    },
    headerText: {
      color: c.text,
      fontSize: 18,
      fontWeight: 'bold',
    },
    logo: {
      width: 52,
      height: 52,
    },
  });
