import {NativeModules} from 'react-native';

const lockModule = () => NativeModules.AppLockModule;

/** True when the phone has a screen lock (fingerprint, face, PIN, pattern or password). */
export const isAppLockAvailable = async (): Promise<boolean> => {
  try {
    return Boolean(await lockModule()?.isAvailable());
  } catch {
    return false;
  }
};

/** Shows the system unlock prompt. True when the user unlocked. */
export const authenticate = async (
  subtitle = 'Unlock to see your transactions',
): Promise<boolean> => {
  try {
    return Boolean(
      await lockModule()?.authenticate('Unlock FinTrack', subtitle),
    );
  } catch {
    return false;
  }
};

/** Locks again only after the app was in the background this long. */
export const RELOCK_AFTER_MS = 30_000;

/** Whether to lock when the app comes back to the front. */
export const shouldRelock = (
  enabled: boolean,
  backgroundedAt: number | null,
  now: number,
) =>
  enabled && backgroundedAt !== null && now - backgroundedAt >= RELOCK_AFTER_MS;
