import React, {useEffect} from 'react';
import {StyleSheet, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {SPACE} from '../theme';
import {Button} from './ui/Button';
import {Card} from './ui/Card';
import {Icon} from './ui/Icon';
import {Txt} from './ui/Txt';

interface LockScreenProps {
  onUnlock: () => void;
}

/** Covers the app until the user unlocks. Asks once on its own, then waits for a tap. */
export const LockScreen: React.FC<LockScreenProps> = ({onUnlock}) => {
  const insets = useSafeAreaInsets();
  useEffect(() => {
    onUnlock();
  }, [onUnlock]);
  return (
    <View
      style={[
        styles.screen,
        {paddingTop: insets.top, paddingBottom: insets.bottom + 24},
      ]}>
      <View style={styles.middle}>
        <Card style={styles.logo}>
          <Icon name="mark" size={44} />
        </Card>
        <View style={styles.text}>
          <Txt size={20} weight={700}>
            FinTrack is locked
          </Txt>
          <Txt size={14} weight={400} color="mid">
            Use your fingerprint, face or PIN
          </Txt>
        </View>
      </View>
      <Button label="Unlock" onPress={onUnlock} />
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {flex: 1, paddingHorizontal: SPACE.side},
  middle: {flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16},
  logo: {
    width: 72,
    height: 72,
    padding: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {alignItems: 'center', gap: 4},
});
