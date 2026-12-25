import React from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {useThemedStyles} from '../../state/settings';
import {Palette, RADIUS} from '../../theme';
import {Icon, IconName} from './Icon';
import {ColorName, Txt} from './Txt';

/** The 40 dp square with an icon at the start of a row. */
export const Tile: React.FC<{icon: IconName; color?: ColorName}> = ({
  icon,
  color = 'tileInk',
}) => {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.tile}>
      <Icon name={icon} size={20} color={color} />
    </View>
  );
};

/** Money out or in: an arrow and a colour, the same wherever a transaction shows. */
export const DirectionTile: React.FC<{out: boolean; small?: boolean}> = ({
  out,
  small,
}) => {
  const styles = useThemedStyles(makeStyles);
  return (
    <View
      style={[
        styles.tile,
        small && styles.smallTile,
        out ? styles.outTile : styles.inTile,
      ]}>
      <Icon
        name={out ? 'out' : 'in'}
        size={small ? 15 : 20}
        color={out ? 'expense' : 'received'}
      />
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
  /** Read aloud in place of the texts, when they need more words. */
  spoken?: string;
  /** Shows that a tap opens more. */
  chevron?: boolean;
  /** Between the title and the text under it, such as a budget bar. */
  children?: React.ReactNode;
}

/** One line of a list inside a card. The line above it starts at the text, not the tile. */
export const Row: React.FC<RowProps> = ({
  title,
  sub,
  subColor = 'soft',
  lead,
  right: end,
  first,
  onPress,
  hint,
  spoken,
  chevron,
  children,
}) => {
  const styles = useThemedStyles(makeStyles);
  const right = chevron ? (
    <View style={styles.end}>
      {end}
      <Icon name="right" size={14} color="soft" />
    </View>
  ) : (
    end
  );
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
              <Txt
                size={16}
                weight={600}
                numberOfLines={1}
                style={styles.shrink}>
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
      accessibilityLabel={spoken}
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
    smallTile: {width: 26, height: 26, borderRadius: 13},
    outTile: {backgroundColor: c.expenseTile},
    inTile: {backgroundColor: c.receivedTile},
    row: {flexDirection: 'row', alignItems: 'center', gap: 12},
    end: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginRight: -4,
    },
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
