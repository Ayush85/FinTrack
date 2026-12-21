import React, {useEffect} from 'react';
import {Image, StyleSheet, Text, View} from 'react-native';
import {useThemedStyles} from '../state/settings';
import {Palette} from '../theme';
import {Button} from './ui/Button';

interface LockScreenProps {
  onUnlock: () => void;
}

/** Covers the app until the user unlocks. Asks once on its own, then waits for a tap. */
export const LockScreen: React.FC<LockScreenProps> = ({onUnlock}) => {
  const styles = useThemedStyles(makeStyles);
  useEffect(() => {
    onUnlock();
  }, [onUnlock]);
  return (
    <View style={styles.container}>
      <Image
        source={require('../assets/logo.png')}
        style={styles.logo}
        resizeMode="contain"
      />
      <Text style={styles.title}>FinTrack is locked</Text>
      <Button label="Unlock" onPress={onUnlock} />
    </View>
  );
};

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    container: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 32,
    },
    logo: {width: 72, height: 72, marginBottom: 16},
    title: {color: c.text, fontSize: 20, fontWeight: 'bold', marginBottom: 16},
  });
