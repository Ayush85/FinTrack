import React from 'react';
import {StatusBar} from 'react-native';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import FinTrack from './src/screens/FinTrack';
import {Backdrop, LockScreen} from './src/components';
import {SettingsProvider, useSettings, useTheme} from './src/state/settings';
import {UserDataProvider} from './src/state/userData';
import {useAppLock} from './src/hooks';

const Root: React.FC = () => {
  const {settings, loaded} = useSettings();
  const colors = useTheme();
  const {locked, unlock} = useAppLock(settings.appLock, loaded);
  return (
    <>
      <StatusBar barStyle={colors.isDark ? 'light-content' : 'dark-content'} />
      {!loaded ? (
        <Backdrop />
      ) : locked ? (
        <Backdrop>
          <LockScreen onUnlock={unlock} />
        </Backdrop>
      ) : (
        <FinTrack />
      )}
    </>
  );
};

const App: React.FC = () => (
  <SafeAreaProvider>
    <SettingsProvider>
      <UserDataProvider>
        <Root />
      </UserDataProvider>
    </SettingsProvider>
  </SafeAreaProvider>
);

export default App;
