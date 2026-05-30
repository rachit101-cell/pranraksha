// src/navigation/index.tsx
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator }   from '@react-navigation/bottom-tabs';
import { Platform } from 'react-native';
import { Ionicons }  from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { COLORS, TYPOGRAPHY, SPACING } from '../theme';
import { RootStackParamList, MainTabParamList } from '../types';

// ─── User screens ─────────────────────────────────────────────
import LoginSelectionScreen  from '../screens/LoginSelectionScreen';
import HomeScreen            from '../screens/HomeScreen';
import MonitorScreen         from '../screens/MonitorScreen';
import ProfileScreen         from '../screens/ProfileScreen';
import CrashAlertScreen      from '../screens/CrashAlertScreen';
import TriageAIScreen        from '../screens/TriageAIScreen';
import AmbulanceTrackingScreen from '../screens/AmbulanceTrackingScreen';
import SamaritanScreen       from '../screens/SamaritanScreen';

// ─── Hospital navigator ───────────────────────────────────────
import HospitalNavigator from './HospitalNavigator';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tabs  = createBottomTabNavigator<MainTabParamList>();

// ─── User bottom tabs ─────────────────────────────────────────
function MainTabs() {
  const insets    = useSafeAreaInsets();
  const bottomPad = insets.bottom > 0 ? insets.bottom : SPACING.sm;

  return (
    <Tabs.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: COLORS.white,
          borderTopColor:  COLORS.border,
          borderTopWidth:  1,
          paddingBottom:   bottomPad,
          paddingTop:      SPACING.sm,
          height:          56 + bottomPad,
          ...(Platform.OS === 'ios'
            ? { shadowColor: '#000', shadowOffset: { width: 0, height: -2 }, shadowOpacity: 0.06, shadowRadius: 8 }
            : { elevation: 8 }),
        },
        tabBarActiveTintColor:   COLORS.primary,
        tabBarInactiveTintColor: COLORS.textTertiary,
        tabBarLabelStyle: {
          fontSize:   TYPOGRAPHY.xs,
          fontWeight: TYPOGRAPHY.medium,
          marginTop:  2,
        },
        tabBarIcon: ({ focused, color }) => {
          const icons: Record<string, [string, string]> = {
            Home:    ['shield-checkmark',   'shield-checkmark-outline' ],
            Monitor: ['map',                'map-outline'               ],
            Profile: ['person-circle',      'person-circle-outline'    ],
          };
          const [active, inactive] = icons[route.name] ?? ['ellipse', 'ellipse-outline'];
          return (
            <Ionicons
              name={(focused ? active : inactive) as any}
              size={22}
              color={color}
            />
          );
        },
      })}
    >
      <Tabs.Screen name="Home"    component={HomeScreen}    options={{ title: 'Guardian' }} />
      <Tabs.Screen name="Monitor" component={MonitorScreen} options={{ title: 'Map'      }} />
      <Tabs.Screen name="Profile" component={ProfileScreen} options={{ title: 'Profile'  }} />
    </Tabs.Navigator>
  );
}

// ─── Root stack ───────────────────────────────────────────────
export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="LoginSelection"
        screenOptions={{ headerShown: false, animation: 'slide_from_bottom' }}
      >
        {/* Role selection — first screen */}
        <Stack.Screen
          name="LoginSelection"
          component={LoginSelectionScreen}
          options={{ animation: 'fade', gestureEnabled: false }}
        />

        {/* User app */}
        <Stack.Screen
          name="MainTabs"
          component={MainTabs}
          options={{ animation: 'slide_from_right', gestureEnabled: false }}
        />

        {/* Hospital app */}
        <Stack.Screen
          name="HospitalApp"
          component={HospitalNavigator}
          options={{ animation: 'slide_from_right', gestureEnabled: false }}
        />

        {/* User flow modals */}
        <Stack.Screen
          name="CrashAlert"
          component={CrashAlertScreen}
          options={{ animation: 'fade', gestureEnabled: false }}
        />
        <Stack.Screen name="TriageAI"          component={TriageAIScreen}          options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="AmbulanceTracking" component={AmbulanceTrackingScreen} options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="Samaritan"         component={SamaritanScreen}         options={{ animation: 'slide_from_bottom' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
