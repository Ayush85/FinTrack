import React from 'react';
import {Image, StyleSheet, View, useWindowDimensions} from 'react-native';
import {useTheme} from '../../state/settings';

/**
 * The soft colours behind the glass. It is one still picture, so the glass needs no live blur
 * and looks the same from Android 7 up.
 */
export const BackdropImage: React.FC = () => {
  const colors = useTheme();
  // The window's size, not the parent's, so a pop-up shows the same colours as the screen.
  const {width, height} = useWindowDimensions();
  return (
    <Image
      source={
        colors.isDark
          ? require('../../assets/mesh-dark.jpg')
          : require('../../assets/mesh-light.jpg')
      }
      fadeDuration={0}
      resizeMode="cover"
      style={[styles.image, {width, height: height + 60}]}
    />
  );
};

export const Backdrop: React.FC<{children?: React.ReactNode}> = ({
  children,
}) => {
  const colors = useTheme();
  return (
    <View style={[styles.fill, {backgroundColor: colors.background}]}>
      <BackdropImage />
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  fill: {flex: 1, overflow: 'hidden'},
  image: {position: 'absolute', left: 0, top: 0},
});
