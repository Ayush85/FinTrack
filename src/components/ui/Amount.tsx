import React from 'react';
import {
  Pressable,
  StyleProp,
  StyleSheet,
  TextInput,
  View,
  ViewStyle,
} from 'react-native';
import {useTheme} from '../../state/settings';
import {FONTS} from '../../theme';
import {ForeignCurrency, currencySign, moneyOf, signed} from '../../utils';
import {Icon} from './Icon';
import {Txt} from './Txt';
import {useFocusOnOpen} from './useFocusOnOpen';

/**
 * An amount in a list: a minus for money out, a plus and green for money in. Other currencies
 * carry their sign; Nepali rupees go without.
 */
export const SignedAmount: React.FC<{
  amount: number;
  out: boolean;
  currency?: ForeignCurrency;
}> = ({amount, out, currency}) => (
  <Txt size={16} weight={700} color={out ? 'ink' : 'received'}>
    {signed(moneyOf({amount, currency}), out)}
  </Txt>
);

const Sign: React.FC<{out: boolean}> = ({out}) => (
  <Txt
    size={34}
    weight={800}
    color={out ? 'expense' : 'received'}
    maxFontSizeMultiplier={1}>
    {signed('', out)}
  </Txt>
);

/** The one large amount on a screen, such as 2,384 or the amount being typed. */
export const BigAmount: React.FC<{
  value: string;
  /** Shows a sign: true for money out, false for money in. */
  out?: boolean;
  after?: string;
  center?: boolean;
  faded?: boolean;
  style?: StyleProp<ViewStyle>;
}> = ({value, out, after, center, faded, style}) => (
  <View style={[styles.row, center && styles.center, style]}>
    {out === undefined ? null : <Sign out={out} />}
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
  /** Shows a sign, and a pencil because the amount is already filled in. */
  out?: boolean;
  /** Unset for Nepali rupees. */
  currency?: ForeignCurrency;
}> = ({value, onChange, label, autoFocus, out, currency}) => {
  const colors = useTheme();
  const ref = useFocusOnOpen(!!autoFocus);
  return (
    <View style={[styles.row, styles.center]}>
      {out === undefined ? null : <Sign out={out} />}
      <Txt size={20} weight={600} color="soft">
        {currencySign(currency)}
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
      {out === undefined ? null : (
        <Pressable
          accessible={false}
          hitSlop={12}
          onPress={() => ref.current?.focus()}
          style={styles.pen}>
          <Icon name="pen" size={20} color="soft" />
        </Pressable>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {flexDirection: 'row', alignItems: 'baseline', gap: 6},
  center: {justifyContent: 'center'},
  big: {letterSpacing: -1.8, flexShrink: 1},
  pen: {alignSelf: 'center'},
  input: {
    fontFamily: FONTS[800],
    fontSize: 48,
    letterSpacing: -1.8,
    includeFontPadding: false,
    padding: 0,
    minWidth: 60,
  },
});
