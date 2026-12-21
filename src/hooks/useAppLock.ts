import {useCallback, useEffect, useRef, useState} from 'react';
import {AppState} from 'react-native';
import {authenticate, shouldRelock} from '../services/appLock';

/**
 * Tracks whether the app is locked. Starts locked when the lock is on, and locks again when
 * the app comes back after RELOCK_AFTER_MS in the background.
 */
export const useAppLock = (enabled: boolean, ready: boolean) => {
  const [locked, setLocked] = useState(true);
  const backgroundedAt = useRef<number | null>(null);
  const unlocking = useRef(false);

  useEffect(() => {
    if (ready) {
      setLocked(enabled);
    }
    // Only on first load: turning the lock on later must not lock the open app.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      // The PIN screen puts the app in the background; that must not count.
      if (unlocking.current) {
        return;
      }
      if (state === 'background') {
        backgroundedAt.current = Date.now();
      } else if (state === 'active') {
        if (shouldRelock(enabled, backgroundedAt.current, Date.now())) {
          setLocked(true);
        }
        backgroundedAt.current = null;
      }
    });
    return () => sub.remove();
  }, [enabled]);

  const unlock = useCallback(async () => {
    if (unlocking.current) {
      return;
    }
    unlocking.current = true;
    try {
      if (await authenticate()) {
        setLocked(false);
      }
    } finally {
      unlocking.current = false;
    }
  }, []);

  return {locked: enabled && locked, unlock};
};
