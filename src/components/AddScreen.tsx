import React, {useEffect, useState} from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useThemedStyles} from '../state/settings';
import {Palette, RADIUS, SPACE} from '../theme';
import {TransactionCategory} from '../constants';
import {CASH_ACCOUNT} from '../services/enrich';
import {dayLabel, isSameDay, shortDate} from '../services/period';
import {formatTyped, parseAmountInput, typeKey} from '../utils';
import {
  CATEGORIES_FOR,
  CATEGORY_ICONS,
  SHORT_NAMES,
  SIDES,
  Side,
  TransactionFormValues,
  keepTime,
  typeFor,
} from './form';
import {DateSheet} from './DateSheet';
import {TextSheet} from './TextSheet';
import {BigAmount} from './ui/Amount';
import {Backdrop} from './ui/Backdrop';
import {Button, IconButton} from './ui/Button';
import {Card, CardHeader} from './ui/Card';
import {Icon} from './ui/Icon';
import {Segmented} from './ui/Segmented';
import {Choices, Sheet} from './ui/Sheet';
import {TopBar} from './ui/TopBar';
import {Txt} from './ui/Txt';

const KEYS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['.', '0', 'del'],
];
/** Height of everything on the screen except the keys and the system bars. */
const REST = 504;
/** Phones with less room than this get a tighter layout, so nothing hides behind the keys. */
const ROOMY = 700;

interface AddScreenProps {
  visible: boolean;
  onClose: () => void;
  onSave: (values: TransactionFormValues) => void;
  /** Accounts to choose from, besides Cash. */
  accounts: string[];
  /** Oldest day that can be picked. */
  oldest: Date;
}

type Panel = 'Name' | 'Account' | 'Date' | 'Note' | null;

/** Adds a transaction by hand: amount on its own number pad, a category, and the rest optional. */
export const AddScreen: React.FC<AddScreenProps> = ({
  visible,
  onClose,
  onSave,
  accounts,
  oldest,
}) => {
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const {height} = useWindowDimensions();
  const [side, setSide] = useState<Side>('Expense');
  const [text, setText] = useState('');
  const [category, setCategory] = useState<TransactionCategory>('Payment');
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [account, setAccount] = useState(CASH_ACCOUNT);
  const [date, setDate] = useState(() => new Date());
  const [panel, setPanel] = useState<Panel>(null);

  useEffect(() => {
    if (visible) {
      setSide('Expense');
      setText('');
      setCategory('Payment');
      setName('');
      setNote('');
      setAccount(CASH_ACCOUNT);
      setDate(new Date());
      setPanel(null);
    }
  }, [visible]);

  const pickSide = (next: Side) => {
    setSide(next);
    if (!CATEGORIES_FOR[next].includes(category)) {
      setCategory(CATEGORIES_FOR[next][0]);
    }
  };
  const amount = parseAmountInput(text);
  const closePanel = () => setPanel(null);
  const room = height - insets.top - insets.bottom;
  const compact = room < ROOMY;
  const keyHeight = compact
    ? 38
    : Math.min(72, Math.max(46, (room - REST) / 4));
  const details: Array<{panel: Panel & string; value: string}> = [
    {panel: 'Name', value: name},
    {panel: 'Account', value: account},
    {
      panel: 'Date',
      value: isSameDay(date, new Date()) ? dayLabel(date) : shortDate(date),
    },
    {panel: 'Note', value: note},
  ];

  return (
    <Modal
      visible={visible}
      animationType="slide"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}>
      <Backdrop>
        <View style={{height: insets.top}} />
        <TopBar
          title="Add"
          right={<IconButton icon="close" label="Close" onPress={onClose} />}
        />
        <ScrollView
          style={styles.flex}
          contentContainerStyle={[styles.content, compact && styles.tight]}
          showsVerticalScrollIndicator={false}>
          <Card style={compact && styles.small}>
            <Segmented options={SIDES} value={side} onChange={pickSide} />
            <BigAmount
              center
              value={formatTyped(text)}
              out={side === 'Expense'}
              faded={!text}
              style={compact ? styles.amountSmall : styles.amount}
            />
          </Card>
          <Card style={compact && styles.small}>
            {compact ? null : <CardHeader title="Category" />}
            <View style={[styles.categories, compact && styles.flush]}>
              {CATEGORIES_FOR[side].map(c => {
                const on = c === category;
                return (
                  <Pressable
                    key={c}
                    accessibilityRole="button"
                    accessibilityLabel={c}
                    accessibilityState={{selected: on}}
                    onPress={() => setCategory(c)}
                    style={styles.category}>
                    <View style={[styles.tile, on && styles.tileOn]}>
                      <Icon
                        name={CATEGORY_ICONS[c]}
                        size={21}
                        color={on ? 'onAccent' : 'tileInk'}
                      />
                    </View>
                    <Txt
                      size={compact ? 11 : 12}
                      weight={on ? 700 : 500}
                      color={on ? 'ink' : 'mid'}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      maxFontSizeMultiplier={1}
                      style={styles.categoryName}>
                      {SHORT_NAMES[c]}
                    </Txt>
                  </Pressable>
                );
              })}
            </View>
          </Card>
          <Card style={[styles.details, compact && styles.small]}>
            {details.map((d, i) => (
              <Pressable
                key={d.panel}
                accessibilityRole="button"
                accessibilityLabel={`${d.panel}, ${d.value || 'not set'}`}
                onPress={() => setPanel(d.panel)}
                style={[styles.detail, i > 0 && styles.detailLine]}>
                <Txt size={12} color="soft" maxFontSizeMultiplier={1.1}>
                  {d.panel}
                </Txt>
                <Txt
                  size={14}
                  weight={600}
                  color={d.value ? 'ink' : 'soft'}
                  numberOfLines={1}
                  maxFontSizeMultiplier={1.1}>
                  {d.value || 'Add'}
                </Txt>
              </Pressable>
            ))}
          </Card>
        </ScrollView>
        <View
          style={[
            styles.pad,
            compact && styles.tightPad,
            {paddingBottom: Math.max(insets.bottom, 8) + (compact ? 8 : 16)},
          ]}>
          {KEYS.map(row => (
            <View key={row[0]} style={styles.keys}>
              {row.map(k => (
                <Pressable
                  key={k}
                  accessibilityRole="button"
                  accessibilityLabel={
                    k === 'del' ? 'Delete' : k === '.' ? 'Decimal point' : k
                  }
                  onPress={() => setText(t => typeKey(t, k))}
                  onLongPress={k === 'del' ? () => setText('') : undefined}
                  style={({pressed}) => [
                    styles.key,
                    {height: keyHeight},
                    pressed && styles.pressed,
                  ]}>
                  {k === 'del' ? (
                    <Icon name="backspace" size={24} />
                  ) : (
                    <Txt size={22} weight={600} maxFontSizeMultiplier={1}>
                      {k}
                    </Txt>
                  )}
                </Pressable>
              ))}
            </View>
          ))}
          <Button
            label={`Save ${side.toLowerCase()}`}
            disabled={amount === null}
            style={styles.save}
            onPress={() =>
              amount !== null &&
              onSave({
                type: typeFor(side, category),
                amount,
                category,
                note,
                date,
                merchant: name,
                account,
              })
            }
          />
        </View>
      </Backdrop>

      <TextSheet
        visible={panel === 'Name'}
        title="Name"
        value={name}
        placeholder="Shop or person"
        maxLength={60}
        onClose={closePanel}
        onDone={t => {
          setName(t);
          closePanel();
        }}
      />
      <TextSheet
        visible={panel === 'Note'}
        title="Note"
        value={note}
        placeholder="Optional"
        maxLength={200}
        onClose={closePanel}
        onDone={t => {
          setNote(t);
          closePanel();
        }}
      />
      <Sheet visible={panel === 'Account'} title="Account" onClose={closePanel}>
        <Choices
          options={[
            CASH_ACCOUNT,
            ...accounts.filter(a => a !== CASH_ACCOUNT),
          ].map(a => ({key: a, label: a}))}
          selected={account}
          onPick={a => {
            setAccount(a);
            closePanel();
          }}
        />
      </Sheet>
      <DateSheet
        single
        visible={panel === 'Date'}
        from={date}
        to={date}
        oldest={oldest}
        onClose={closePanel}
        onPick={d => {
          setDate(keepTime(d, date));
          closePanel();
        }}
      />
    </Modal>
  );
};

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    flex: {flex: 1},
    content: {
      paddingHorizontal: SPACE.side,
      paddingBottom: SPACE.gap,
      gap: SPACE.gap,
    },
    tight: {paddingBottom: 8, gap: 8},
    small: {paddingVertical: 7},
    flush: {marginTop: 0},
    amount: {marginTop: 16, marginBottom: 4},
    amountSmall: {marginTop: 4},
    categories: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: 12,
      marginHorizontal: -6,
    },
    categoryName: {letterSpacing: -0.2},
    category: {flexGrow: 1, flexBasis: 0, alignItems: 'center', gap: 6},
    tile: {
      width: 44,
      height: 44,
      borderRadius: RADIUS.tile,
      backgroundColor: c.tile,
      alignItems: 'center',
      justifyContent: 'center',
    },
    tileOn: {backgroundColor: c.accent},
    details: {flexDirection: 'row', paddingVertical: 11},
    detail: {flex: 1, minHeight: 40, justifyContent: 'center', gap: 2},
    detailLine: {borderLeftWidth: 1, borderLeftColor: c.line, paddingLeft: 12},
    pad: {paddingHorizontal: SPACE.side, gap: 8},
    tightPad: {gap: 6},
    keys: {flexDirection: 'row', gap: 8},
    key: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: RADIUS.control,
      borderWidth: 1,
      borderColor: c.edge,
      backgroundColor: c.control,
    },
    pressed: {opacity: 0.6},
    save: {marginTop: 8},
  });
