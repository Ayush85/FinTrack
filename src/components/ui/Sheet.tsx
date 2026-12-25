import React, {useEffect, useRef} from 'react';
import {
  Animated,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useThemedStyles} from '../../state/settings';
import {Palette, RADIUS, SPACE} from '../../theme';
import {BackdropImage} from './Backdrop';
import {IconButton} from './Button';
import {Icon} from './Icon';
import {TopBar} from './TopBar';
import {Card} from './Card';
import {Txt} from './Txt';

interface SheetProps {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

/** A panel at the bottom of the screen, used for forms and choices. */
export const Sheet: React.FC<SheetProps> = ({
  visible,
  title,
  onClose,
  children,
}) => {
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const slide = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (visible) {
      slide.setValue(1);
      Animated.timing(slide, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, slide]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      // Back closes the keyboard first, so nothing typed is lost by accident.
      onRequestClose={() =>
        Keyboard.isVisible() ? Keyboard.dismiss() : onClose()
      }>
      <KeyboardAvoidingView
        style={[styles.wrap, {paddingTop: insets.top + 24}]}
        behavior="padding">
        <Pressable
          style={styles.scrim}
          onPress={onClose}
          accessibilityLabel="Close"
        />
        <Animated.View
          style={[
            styles.panel,
            {
              transform: [
                {
                  translateY: slide.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, 80],
                  }),
                },
              ],
            },
          ]}>
          <BackdropImage />
          <TopBar
            title={title}
            right={<IconButton icon="close" label="Close" onPress={onClose} />}
          />
          <ScrollView
            style={styles.scroll}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={[
              styles.content,
              {paddingBottom: Math.max(insets.bottom, 8) + 16},
            ]}>
            {children}
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

/** A list to choose one thing from. */
export const Choices: React.FC<{
  options: ReadonlyArray<{key: string; label: string}>;
  selected?: string;
  onPick: (key: string) => void;
}> = ({options, selected, onPick}) => {
  const styles = useThemedStyles(makeStyles);
  return (
    <Card style={styles.choices}>
      {options.map((o, i) => {
        const on = o.key === selected;
        return (
          <Pressable
            key={o.key}
            accessibilityRole="button"
            accessibilityState={{selected: on}}
            onPress={() => onPick(o.key)}
            style={[styles.choice, i > 0 && styles.line]}>
            <Txt
              size={16}
              weight={on ? 700 : 500}
              numberOfLines={1}
              style={styles.label}>
              {o.label}
            </Txt>
            {on ? <Icon name="check" size={20} /> : null}
          </Pressable>
        );
      })}
    </Card>
  );
};

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    wrap: {flex: 1, justifyContent: 'flex-end'},
    scrim: {...StyleSheet.absoluteFill, backgroundColor: c.scrim},
    // Shrinks when the keyboard opens, and its content scrolls.
    panel: {
      flexShrink: 1,
      backgroundColor: c.background,
      borderTopLeftRadius: RADIUS.card,
      borderTopRightRadius: RADIUS.card,
      overflow: 'hidden',
      paddingTop: 4,
    },
    scroll: {flexGrow: 0, flexShrink: 1},
    content: {paddingHorizontal: SPACE.side, gap: SPACE.gap},
    choices: {paddingVertical: 3},
    choice: {
      minHeight: 52,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
    },
    line: {borderTopWidth: 1, borderTopColor: c.line},
    label: {flexShrink: 1},
  });
