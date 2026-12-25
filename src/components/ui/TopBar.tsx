import React from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {SPACE, TOP_BAR} from '../../theme';
import {Icon} from './Icon';
import {Txt} from './Txt';

interface TopBarProps {
  title: string;
  /** Makes the title a button with an arrow beside it. */
  onPressTitle?: () => void;
  titleHint?: string;
  /** Icon buttons. They hang over the margin so the icons line up with the cards. */
  right?: React.ReactNode;
  /** Text or a text button, which stays inside the margin. */
  detail?: React.ReactNode;
}

/** The slim title row of every screen and pop-up. */
export const TopBar: React.FC<TopBarProps> = ({
  title,
  onPressTitle,
  titleHint,
  right,
  detail,
}) => {
  const text = (
    <Txt
      size={18}
      weight={700}
      numberOfLines={1}
      maxFontSizeMultiplier={1.15}
      style={styles.title}
      accessibilityRole={onPressTitle ? undefined : 'header'}>
      {title}
    </Txt>
  );
  return (
    <View style={styles.bar}>
      {onPressTitle ? (
        <Pressable
          accessibilityRole="button"
          accessibilityHint={titleHint}
          onPress={onPressTitle}
          style={styles.button}>
          {text}
          <Icon name="drop" size={18} />
        </Pressable>
      ) : (
        text
      )}
      {detail}
      {right ? <View style={styles.right}>{right}</View> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    height: TOP_BAR,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: SPACE.side,
    gap: 8,
  },
  title: {letterSpacing: -0.3, flexShrink: 1},
  button: {
    height: TOP_BAR,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 1,
  },
  right: {flexDirection: 'row', marginRight: -13},
});
