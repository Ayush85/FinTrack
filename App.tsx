import React from 'react';
import {StatusBar} from 'react-native';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import FinTrack from './src/screens/FinTrack';

const App: React.FC = () => (
  <SafeAreaProvider>
    <StatusBar barStyle="dark-content" />
    <FinTrack />
  </SafeAreaProvider>
);

export default App;
