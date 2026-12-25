import React from 'react';
import {ScrollView, StyleSheet, View, useWindowDimensions} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useThemedStyles} from '../state/settings';
import {Palette, RADIUS, SPACE} from '../theme';
import {Button} from './ui/Button';
import {Card} from './ui/Card';
import {Icon} from './ui/Icon';
import {SignedAmount} from './ui/Amount';
import {DirectionTile, Row} from './ui/Row';
import {Txt} from './ui/Txt';

interface WelcomeScreenProps {
  onAllow: () => void;
  onSkip: () => void;
}

/** Made-up messages, only to show what the app does. */
const EXAMPLES = [
  {text: 'Rs 940 paid from eSewa to Foodmandu', opacity: 0.55},
  {text: 'Rs 200 recharge done for Ncell', opacity: 0.8},
  {text: 'Rs 1,860 debited at Bhatbhateni', opacity: 1},
];

/**
 * The first thing a new user sees: what FinTrack reads, why, and that it stays on the phone.
 * Android's own SMS question comes only after they tap Allow SMS.
 */
export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  onAllow,
  onSkip,
}) => {
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  // On a short phone one example is enough, so the explanation fits without scrolling.
  const {height} = useWindowDimensions();
  const examples = height < 720 ? EXAMPLES.slice(-1) : EXAMPLES;
  return (
    <View
      style={[
        styles.screen,
        {
          paddingTop: insets.top,
          paddingBottom: Math.max(insets.bottom, 8) + 8,
        },
      ]}>
      <ScrollView
        style={styles.fill}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        <View
          style={styles.example}
          importantForAccessibility="no-hide-descendants">
          {examples.map(e => (
            <View key={e.text} style={[styles.bubble, {opacity: e.opacity}]}>
              <Icon name="message" size={18} color="soft" />
              <Txt size={14} numberOfLines={1} style={styles.bubbleText}>
                {e.text}
              </Txt>
            </View>
          ))}
          <View style={styles.arrow}>
            <Icon name="arrowDown" size={20} color="soft" />
          </View>
          <Card style={styles.result}>
            <Row
              first
              lead={<DirectionTile out />}
              title="Bhatbhateni"
              sub="Payment, today"
              right={<SignedAmount amount={1860} out />}
            />
          </Card>
        </View>
        <Txt
          size={34}
          weight={800}
          style={styles.title}
          maxFontSizeMultiplier={1.1}>
          Your bank texts, sorted
        </Txt>
        <Txt size={16} weight={400} color="mid" style={styles.text}>
          FinTrack reads bank and wallet SMS and lists your income and expenses.
          They never leave this phone.
        </Txt>
      </ScrollView>
      <View style={styles.buttons}>
        <Button label="Allow SMS" onPress={onAllow} />
        <Button kind="text" label="Add by hand instead" onPress={onSkip} />
      </View>
    </View>
  );
};

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    screen: {flex: 1},
    fill: {flex: 1},
    content: {
      flexGrow: 1,
      paddingHorizontal: SPACE.side,
      paddingBottom: 24,
    },
    buttons: {paddingHorizontal: SPACE.side, gap: 8},
    example: {
      flexGrow: 1,
      justifyContent: 'center',
      gap: 8,
      paddingVertical: 24,
    },
    bubble: {
      minHeight: 48,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingHorizontal: SPACE.card - 1,
      borderRadius: RADIUS.control,
      borderWidth: 1,
      borderColor: c.edge,
      backgroundColor: c.control,
    },
    bubbleText: {flexShrink: 1},
    arrow: {height: 32, alignItems: 'center', justifyContent: 'center'},
    result: {paddingVertical: 9},
    title: {letterSpacing: -1.1, lineHeight: 38},
    text: {lineHeight: 24, marginTop: 12},
  });
