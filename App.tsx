import { registerRootComponent } from 'expo';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { LogBox } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import AppNavigator from './src/navigation';
import { NotificationService } from './src/services/NotificationService';
import { useAppStore } from './src/store/useAppStore';
import { SamaritanAlert } from './src/types';

LogBox.ignoreLogs([
  'Non-serializable values',
  'VirtualizedLists should never be nested',
  'componentWillReceiveProps',
  'Warning: Each child',
  'new NativeEventEmitter',
  'expo-notifications',
  'Android Push notifications',
  'Text strings must be rendered within a <Text>',
]);

function App() {
  const store = useAppStore();

  useEffect(() => {
    NotificationService.requestPermissions();
    const sub = NotificationService.addNotificationResponseListener((response) => {
      const data = response.notification.request.content.data as any;
      if (data?.type === 'SAMARITAN_ALERT') {
        const mockAlert: SamaritanAlert = {
          incidentId:           'INC-DEMO',
          distanceMeters:       280,
          address:              'NH-48 Guindy Flyover, Chennai',
          severityScore:        3.8,
          ambulanceEtaMinutes:  6,
          injuryTypes:          ['chest', 'limb'],
          firstAidInstructions: 'Apply firm pressure to any bleeding wounds.',
        };
        store.setActiveAlert(mockAlert);
      }
    });
    return () => sub.remove();
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" backgroundColor="#FFFFFF" />
      <AppNavigator />
    </SafeAreaProvider>
  );
}

registerRootComponent(App);
export default App;