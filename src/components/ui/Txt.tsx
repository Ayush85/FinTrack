import React from 'react';
import {StyleSheet, Text, TextProps} from 'react-native';
import {useTheme} from '../../state/settings';
import {FONTS, Palette, Weight} from '../../theme';

export type ColorName = Exclude<keyof Palette, 'isDark'>;

interface TxtProps extends TextProps {
  size?: number;
  weight?: Weight;
  color?: ColorName;
}

/** Text in the app's font. Grows with the phone's text size, up to 1.3 times. */
export const Txt: React.FC<TxtProps> = ({
  size = 15,
  weight = 500,
  color = 'ink',
  style,
  ...rest
}) => {
  const colors = useTheme();
  return (
    <Text
      maxFontSizeMultiplier={1.3}
      {...rest}
      style={[
        styles.text,
        {
          fontFamily: FONTS[weight],
          fontSize: size,
          color: colors[color],
        },
        style,
      ]}
    />
  );
};

const styles = StyleSheet.create({text: {includeFontPadding: false}});
