import React from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {useThemedStyles} from '../state/settings';
import {Palette, RADIUS, SPACE} from '../theme';
import {Card} from './ui/Card';
import {Icon} from './ui/Icon';
import {Txt} from './ui/Txt';

/** An amber strip for something that needs the user, such as SMS access being off. */
export const Notice: React.FC<{
  title: string;
  text: string;
  action: string;
  onPress: () => void;
}> = ({title, text, action, onPress}) => {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.box}>
      <Icon name="message" size={22} color="onNotice" />
      <View style={styles.text}>
        <Txt size={16} weight={700} color="onNotice">
          {title}
        </Txt>
        <Txt size={13} color="onNotice">
          {text}
        </Txt>
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={styles.button}
        hitSlop={4}>
        <Txt size={14} weight={700} color="onAccent">
          {action}
        </Txt>
      </Pressable>
    </View>
  );
};

/** Shown in place of a list with nothing in it. */
export const Empty: React.FC<{title: string; text: string}> = ({
  title,
  text,
}) => {
  const styles = useThemedStyles(makeStyles);
  return (
    <Card style={styles.empty}>
      <Txt size={16} weight={700}>
        {title}
      </Txt>
      <Txt size={14} weight={400} color="mid" style={styles.center}>
        {text}
      </Txt>
    </Card>
  );
};

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    box: {
      minHeight: 72,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingHorizontal: SPACE.card - 1,
      paddingVertical: 12,
      borderRadius: RADIUS.card,
      borderWidth: 1,
      borderColor: c.edge,
      backgroundColor: c.notice,
    },
    text: {flex: 1, gap: 1},
    button: {
      height: 40,
      justifyContent: 'center',
      paddingHorizontal: 16,
      borderRadius: RADIUS.control,
      backgroundColor: c.accent,
    },
    empty: {alignItems: 'center', paddingVertical: 40, gap: 4},
    center: {textAlign: 'center'},
  });
