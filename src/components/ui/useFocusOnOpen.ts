import {ComponentRef, useEffect, useRef} from 'react';
import {TextInput} from 'react-native';

/**
 * Opens the keyboard for a field once its pop-up is on screen. Android gives the first field of
 * a new window the cursor but no keyboard, and focusing a field that already has the cursor
 * does nothing, so this lets go of it first.
 */
export const useFocusOnOpen = (enabled = true) => {
  const ref = useRef<ComponentRef<typeof TextInput>>(null);
  useEffect(() => {
    if (!enabled) {
      return;
    }
    let timer = setTimeout(() => {
      ref.current?.blur();
      timer = setTimeout(() => ref.current?.focus(), 50);
    }, 250);
    return () => clearTimeout(timer);
  }, [enabled]);
  return ref;
};
