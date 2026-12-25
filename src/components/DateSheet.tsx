import React, {useEffect, useState} from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {useThemedStyles} from '../state/settings';
import {Palette, RADIUS} from '../theme';
import {
  dayOf,
  isSameDay,
  monthLabel,
  monthWeeks,
  rangeLabel,
  shortDate,
} from '../services/period';
import {Button, IconButton} from './ui/Button';
import {Card} from './ui/Card';
import {Sheet} from './ui/Sheet';
import {Txt} from './ui/Txt';

const DAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

interface DateSheetProps {
  visible: boolean;
  onClose: () => void;
  /** The dates chosen now. */
  from: Date | null;
  to: Date | null;
  /** Oldest day that can be picked. */
  oldest: Date;
  /** One day only, for the date of a transaction. */
  single?: boolean;
  shortcuts?: Array<{label: string; onPress: () => void}>;
  onPick: (from: Date, to: Date) => void;
}

/** A calendar for one day or a range of days, up to today. */
export const DateSheet: React.FC<DateSheetProps> = ({
  visible,
  onClose,
  from,
  to,
  oldest,
  single,
  shortcuts,
  onPick,
}) => {
  const styles = useThemedStyles(makeStyles);
  const today = dayOf(new Date());
  const [month, setMonth] = useState(today);
  const [start, setStart] = useState<Date | null>(null);
  const [end, setEnd] = useState<Date | null>(null);

  useEffect(() => {
    if (visible) {
      const last = to ?? from ?? new Date();
      setMonth(new Date(last.getFullYear(), last.getMonth(), 1));
      setStart(from && dayOf(from));
      setEnd(to && dayOf(to));
    }
    // Only when it opens; the picks belong to the sheet until then.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const tap = (d: Date) => {
    if (single || !start || !end || !isSameDay(start, end)) {
      setStart(d);
      setEnd(d);
    } else if (d < start) {
      setStart(d);
    } else {
      setEnd(d);
    }
  };
  const isInside = (d: Date | null) =>
    !!d && !!start && !!end && d >= start && d <= end;
  /** One band behind the chosen days of a week, so no seams show between them. */
  const strip = (week: Array<Date | null>) => {
    const first = week.findIndex(isInside);
    const count = week.filter(isInside).length;
    if (count === 0 || !start || !end || isSameDay(start, end)) {
      return null;
    }
    return (
      <View
        style={[
          styles.strip,
          {left: `${(first / 7) * 100}%`, width: `${(count / 7) * 100}%`},
        ]}
      />
    );
  };
  const move = (n: number) =>
    setMonth(m => new Date(m.getFullYear(), m.getMonth() + n, 1));
  const nextMonth = new Date(month.getFullYear(), month.getMonth() + 1, 1);

  return (
    <Sheet visible={visible} title="Pick a date" onClose={onClose}>
      {shortcuts ? (
        <View style={styles.row}>
          {shortcuts.map(s => (
            <Button
              key={s.label}
              kind="glass"
              label={s.label}
              onPress={s.onPress}
              style={styles.flex}
            />
          ))}
        </View>
      ) : null}
      <Card>
        <View style={styles.month}>
          <IconButton
            icon="left"
            label="Previous month"
            disabled={month <= oldest}
            onPress={() => move(-1)}
          />
          <Txt size={16} weight={700}>
            {monthLabel(month)}
          </Txt>
          <IconButton
            icon="right"
            label="Next month"
            disabled={nextMonth > today}
            onPress={() => move(1)}
          />
        </View>
        <View style={styles.row0}>
          {DAY_LETTERS.map((d, i) => (
            <View key={i} style={styles.weekday}>
              <Txt size={13} weight={600} color="soft">
                {d}
              </Txt>
            </View>
          ))}
        </View>
        {monthWeeks(month).map((week, w) => (
          <View key={w} style={[styles.row0, w > 0 && styles.week]}>
            {strip(week)}
            {week.map((d, i) => {
              if (!d) {
                return <View key={i} style={styles.cell} />;
              }
              const off = d > today || d < oldest;
              const isStart = !!start && isSameDay(d, start);
              const isEnd = !!end && isSameDay(d, end);
              const inside = isInside(d);
              const edge = isStart || isEnd;
              return (
                <View key={i} style={styles.cell}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={shortDate(d)}
                    accessibilityState={{selected: inside, disabled: off}}
                    disabled={off}
                    onPress={() => tap(d)}
                    style={[
                      styles.day,
                      isSameDay(d, today) && styles.today,
                      edge && styles.picked,
                    ]}>
                    <Txt
                      weight={edge || isSameDay(d, today) ? 700 : 500}
                      color={edge ? 'onAccent' : off ? 'faint' : 'ink'}
                      maxFontSizeMultiplier={1.15}>
                      {d.getDate()}
                    </Txt>
                  </Pressable>
                </View>
              );
            })}
          </View>
        ))}
      </Card>
      {single ? null : (
        <Txt size={14} weight={400} color="mid" style={styles.hint}>
          Tap one day, or two for a range.
        </Txt>
      )}
      <Button
        label={
          start && end
            ? `${single ? 'Use' : 'Show'} ${rangeLabel(start, end)}`
            : 'Pick a day'
        }
        disabled={!start || !end}
        onPress={() => start && end && onPick(start, end)}
      />
    </Sheet>
  );
};

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    row: {flexDirection: 'row', gap: 8},
    row0: {flexDirection: 'row'},
    flex: {flex: 1},
    month: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginHorizontal: -4,
      marginTop: -4,
    },
    weekday: {
      flex: 1,
      height: 28,
      alignItems: 'center',
      justifyContent: 'center',
    },
    week: {marginTop: 4},
    cell: {flex: 1, height: 40, alignItems: 'center'},
    strip: {
      position: 'absolute',
      height: 40,
      borderRadius: RADIUS.tile,
      backgroundColor: c.accentSoft,
    },
    day: {
      width: '100%',
      maxWidth: 44,
      height: 40,
      borderRadius: RADIUS.tile,
      alignItems: 'center',
      justifyContent: 'center',
    },
    today: {borderWidth: 1.5, borderColor: c.ink},
    picked: {backgroundColor: c.accent, borderWidth: 0},
    hint: {textAlign: 'center'},
  });
