import React from 'react';
import {StyleSheet, View} from 'react-native';
import {COLORS} from '../../constants';

interface GradientBackgroundProps {
  children: React.ReactNode;
}

/** Left-to-right gradient drawn by React Native itself (no extra native library). */
export const GradientBackground: React.FC<GradientBackgroundProps> = ({children}) => (
  <View style={styles.container}>{children}</View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.GRADIENT.START,
    backgroundImage: `linear-gradient(to right, ${COLORS.GRADIENT.START}, ${COLORS.GRADIENT.END})`,
  },
});
