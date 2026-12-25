import React from 'react';
import {StyleProp, StyleSheet, TextInput, View, ViewStyle} from 'react-native';
import {useTheme} from '../../state/settings';
import {FONTS} from '../../theme';
import {Txt} from './Txt';
import {useFocusOnOpen} from './useFocusOnOpen';

/** The one large amount on a screen, such as 2,384 or the amount being typed. */
export const BigAmount: React.FC<{
  value: string;
  after?: string;
  center?: boolean;
  faded?: boolean;
  style?: StyleProp<ViewStyle>;
}> = ({value, after, center, faded, style}) => (
  <View style={[styles.row, center && styles.center, style]}>
    <Txt size={20} weight={600} color="soft">
      Rs
    </Txt>
    <Txt
      size={48}
      weight={800}
      color={faded ? 'faint' : 'ink'}
      numberOfLines={1}
      adjustsFontSizeToFit
      maxFontSizeMultiplier={1}
      style={styles.big}>
      {value}
    </Txt>
    {after ? (
      <Txt size={16} weight={600} color="mid">
        {after}
      </Txt>
    ) : null}
  </View>
);

/** The same amount as a field, typed with the phone's number keyboard. */
export const AmountInput: React.FC<{
  value: string;
  onChange: (text: string) => void;
  label: string;
  autoFocus?: boolean;
}> = ({value, onChange, label, autoFocus}) => {
  const colors = useTheme();
  const ref = useFocusOnOpen(!!autoFocus);
  return (
    <View style={[styles.row, styles.center]}>
      <Txt size={20} weight={600} color="soft">
        Rs
      </Txt>
      <TextInput
        ref={ref}
        value={value}
        onChangeText={onChange}
        keyboardType="decimal-pad"
        placeholder="0"
        placeholderTextColor={colors.faint}
        selectionColor={colors.soft}
        cursorColor={colors.ink}
        accessibilityLabel={label}
        maxLength={12}
        maxFontSizeMultiplier={1}
        underlineColorAndroid="transparent"
        style={[styles.input, {color: colors.ink}]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  row: {flexDirection: 'row', alignItems: 'baseline', gap: 6},
  center: {justifyContent: 'center'},
  big: {letterSpacing: -1.8, flexShrink: 1},
  input: {
    fontFamily: FONTS[800],
    fontSize: 48,
    letterSpacing: -1.8,
    includeFontPadding: false,
    padding: 0,
    minWidth: 60,
  },
});
