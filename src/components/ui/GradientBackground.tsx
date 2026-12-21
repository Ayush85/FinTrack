import React from 'react';
import {View} from 'react-native';
import {useThemedStyles} from '../../state/settings';

interface GradientBackgroundProps {
  children: React.ReactNode;
}

/** Left-to-right gradient drawn by React Native itself (no extra native library). */
export const GradientBackground: React.FC<GradientBackgroundProps> = ({
  children,
}) => {
  const style = useThemedStyles(c => ({
    flex: 1,
    backgroundColor: c.gradientStart,
    backgroundImage: `linear-gradient(to right, ${c.gradientStart}, ${c.gradientEnd})`,
  }));
  return <View style={style}>{children}</View>;
};
