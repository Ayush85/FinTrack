import React, {useEffect, useState} from 'react';
import {StyleSheet, TextInput} from 'react-native';
import {useTheme} from '../state/settings';
import {FONTS} from '../theme';
import {Button} from './ui/Button';
import {Card} from './ui/Card';
import {Sheet} from './ui/Sheet';
import {useFocusOnOpen} from './ui/useFocusOnOpen';

interface TextSheetProps {
  visible: boolean;
  title: string;
  value: string;
  placeholder: string;
  maxLength: number;
  onClose: () => void;
  onDone: (text: string) => void;
}

/** One line of text to type, with the keyboard already open. */
export const TextSheet: React.FC<TextSheetProps> = ({
  visible,
  title,
  value,
  placeholder,
  maxLength,
  onClose,
  onDone,
}) => {
  const colors = useTheme();
  const [text, setText] = useState(value);
  const ref = useFocusOnOpen(visible);
  useEffect(() => {
    if (visible) {
      setText(value);
    }
  }, [visible, value]);
  return (
    <Sheet visible={visible} title={title} onClose={onClose}>
      <Card style={styles.card}>
        <TextInput
          ref={ref}
          value={text}
          onChangeText={setText}
          placeholder={placeholder}
          placeholderTextColor={colors.soft}
          selectionColor={colors.soft}
          cursorColor={colors.ink}
          underlineColorAndroid="transparent"
          maxLength={maxLength}
          returnKeyType="done"
          onSubmitEditing={() => onDone(text.trim())}
          accessibilityLabel={title}
          style={[styles.input, {color: colors.ink}]}
        />
      </Card>
      <Button label="Done" onPress={() => onDone(text.trim())} />
    </Sheet>
  );
};

const styles = StyleSheet.create({
  card: {paddingVertical: 4},
  input: {
    fontFamily: FONTS[600],
    fontSize: 16,
    minHeight: 48,
    padding: 0,
    includeFontPadding: false,
  },
});
