import React from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {useThemedStyles} from '../../state/settings';
import {Palette, RADIUS} from '../../theme';
import {Icon, IconName} from './Icon';
import {ColorName, Txt} from './Txt';

/** The 40 dp square at the start of a row: an icon or the first letter of a name. */
export const Tile: React.FC<{
  icon?: IconName;
  name?: string;
  color?: ColorName;
}> = ({icon, name, color = 'tileInk'}) => {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.tile}>
      {icon ? (
        <Icon name={icon} size={20} color={color} />
      ) : (
        <Txt size={17} weight={700} color={color} maxFontSizeMultiplier={1}>
          {(name?.match(/[\p{L}\p{N}]/u)?.[0] ?? '?').toUpperCase()}
        </Txt>
      )}
    </View>
  );
};

interface RowProps {
  title: string;
  sub?: string;
  subColor?: ColorName;
  lead?: React.ReactNode;
  right?: React.ReactNode;
  /** The first row of a card has no line above it. */
  first?: boolean;
  onPress?: () => void;
  hint?: string;
  /** Between the title and the text under it, such as a budget bar. */
  children?: React.ReactNode;
}

/** One line of a list inside a card. The line above it starts at the text, not the tile. */
export const Row: React.FC<RowProps> = ({
  title,
  sub,
  subColor = 'soft',
  lead,
  right,
  first,
  onPress,
  hint,
  children,
}) => {
  const styles = useThemedStyles(makeStyles);
  const content = (
    <>
      {lead}
      <View
        style={[
          styles.body,
          !(sub || lead) && styles.short,
          !first && styles.line,
        ]}>
        {children ? (
          <View style={styles.stack}>
            <View style={styles.between}>
              <Txt size={16} weight={600} numberOfLines={1} style={styles.shrink}>
                {title}
              </Txt>
              {right}
            </View>
            {children}
            <Txt size={13} weight={600} color={subColor}>
              {sub}
            </Txt>
          </View>
        ) : (
          <>
            <View style={styles.text}>
              <Txt size={16} weight={600} numberOfLines={1}>
                {title}
              </Txt>
              {sub ? (
                <Txt size={13} weight={400} color={subColor} numberOfLines={1}>
                  {sub}
                </Txt>
              ) : null}
            </View>
            {right}
          </>
        )}
      </View>
    </>
  );
  return onPress ? (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={hint}
      onPress={onPress}
      style={({pressed}) => [styles.row, pressed && styles.pressed]}>
      {content}
    </Pressable>
  ) : (
    <View style={styles.row}>{content}</View>
  );
};

/** A label on the left and its value on the right, 52 dp high. */
export const Field: React.FC<{
  label: string;
  value?: string;
  children?: React.ReactNode;
  first?: boolean;
  onPress?: () => void;
}> = ({label, value, children, first, onPress}) => {
  const styles = useThemedStyles(makeStyles);
  const content = (
    <>
      <Txt color="mid">{label}</Txt>
      {children ?? (
        <View style={styles.value}>
          <Txt weight={600} numberOfLines={1} style={styles.shrink}>
            {value}
          </Txt>
          {onPress ? <Icon name="right" size={16} color="soft" /> : null}
        </View>
      )}
    </>
  );
  const style = [styles.field, !first && styles.line];
  return onPress ? (
    <Pressable accessibilityRole="button" onPress={onPress} style={style}>
      {content}
    </Pressable>
  ) : (
    <View style={style}>{content}</View>
  );
};

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    tile: {
      width: 40,
      height: 40,
      borderRadius: RADIUS.tile,
      backgroundColor: c.tile,
      alignItems: 'center',
      justifyContent: 'center',
    },
    row: {flexDirection: 'row', alignItems: 'center', gap: 12},
    body: {
      flex: 1,
      minHeight: 60,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
      borderTopWidth: 1,
      borderTopColor: 'transparent',
    },
    short: {minHeight: 52},
    line: {borderTopWidth: 1, borderTopColor: c.line},
    text: {flex: 1, gap: 2},
    stack: {flex: 1, gap: 5, paddingVertical: 8},
    between: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
    },
    shrink: {flexShrink: 1},
    pressed: {opacity: 0.6},
    field: {
      minHeight: 52,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 16,
      borderTopColor: 'transparent',
    },
    value: {
      flexShrink: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
  });
