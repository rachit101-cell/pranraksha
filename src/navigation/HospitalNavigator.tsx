// src/navigation/HospitalNavigator.tsx
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useNavigation }            from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons }  from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { COLORS, TYPOGRAPHY, SPACING, RADIUS } from '../theme';
import { RootStackParamList } from '../types';

import IncomingAlertsScreen from '../screens/hospital/IncomingAlertsScreen';
import LiveTrackingScreen   from '../screens/hospital/LiveTrackingScreen';
import TraumaPrepScreen     from '../screens/hospital/TraumaPrepScreen';
import MISTReportScreen     from '../screens/hospital/MISTReportScreen';
import ResourcesScreen      from '../screens/hospital/ResourcesScreen';

export type HospitalTabParamList = {
  HospAlerts:    undefined;
  HospTracking:  undefined;
  HospPrep:      undefined;
  HospMIST:      undefined;
  HospResources: undefined;
};

const Tabs = createBottomTabNavigator<HospitalTabParamList>();

export default function HospitalNavigator() {
  const navigation = useNavigation<any>();
  const insets     = useSafeAreaInsets();
  const bottomPad  = insets.bottom > 0 ? insets.bottom : SPACING.sm;

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.primaryLight }}>

      {/* ── Hospital top bar — with proper safe area top padding ── */}
      <View style={[styles.hospitalTopBar, { paddingTop: insets.top + SPACING.sm }]}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.navigate('LoginSelection')}
        >
          <Ionicons name="arrow-back" size={15} color={COLORS.primaryDark} />
        np  <Text style={styles.backBtnText}>Switch role</Text>
        </TouchableOpacity>

        <View style={styles.brand}>
          <Ionicons name="business" size={14} color={COLORS.primary} />
          <Text style={styles.brandText}>Hospital Dashboard</Text>
        </View>

        <View style={styles.livePill}>
          <View style={styles.liveDot} />
          <Text style={styles.liveText}>Live</Text>
        </View>
      </View>

      {/* ── Tab navigator ── */}
      <Tabs.Navigator
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarStyle: {
            backgroundColor:  COLORS.white,
            borderTopColor:   COLORS.border,
            borderTopWidth:   1,
            paddingBottom:    bottomPad,
            paddingTop:       SPACING.sm,
            height:           56 + bottomPad,
            ...(Platform.OS === 'ios'
              ? { shadowColor: '#000', shadowOffset: { width: 0, height: -2 }, shadowOpacity: 0.06, shadowRadius: 8 }
              : { elevation: 8 }),
          },
          tabBarActiveTintColor:   COLORS.primary,
          tabBarInactiveTintColor: COLORS.textTertiary,
          tabBarLabelStyle: {
            fontSize:   9,
            fontWeight: TYPOGRAPHY.semibold,
            marginTop:  1,
          },
          tabBarIcon: ({ focused, color }) => {
            const icons: Record<string, [string, string]> = {
              HospAlerts:    ['alert-circle',   'alert-circle-outline'   ],
              HospTracking:  ['map',            'map-outline'            ],
              HospPrep:      ['checkbox',       'checkbox-outline'       ],
              HospMIST:      ['document-text',  'document-text-outline'  ],
              HospResources: ['stats-chart',    'stats-chart-outline'    ],
            };
            const [active, inactive] = icons[route.name] ?? ['ellipse', 'ellipse-outline'];
            return (
              <Ionicons name={(focused ? active : inactive) as any} size={21} color={color} />
            );
          },
        })}
      >
        <Tabs.Screen
          name="HospAlerts"
          component={IncomingAlertsScreen}
          options={{
            title: 'Alerts',
            tabBarBadge: 3,
            tabBarBadgeStyle: { backgroundColor: COLORS.emergency, fontSize: 10 },
          }}
        />
        <Tabs.Screen name="HospTracking"  component={LiveTrackingScreen} options={{ title: 'Tracking'  }} />
        <Tabs.Screen name="HospPrep"      component={TraumaPrepScreen}   options={{ title: 'Prep'      }} />
        <Tabs.Screen name="HospMIST"      component={MISTReportScreen}   options={{ title: 'MIST'      }} />
        <Tabs.Screen name="HospResources" component={ResourcesScreen}    options={{ title: 'Resources' }} />
      </Tabs.Navigator>
    </View>
  );
}

const styles = StyleSheet.create({
  hospitalTopBar: {
    flexDirection:    'row',
    alignItems:       'center',
    justifyContent:   'space-between',
    paddingHorizontal: SPACING.base,
    paddingBottom:    SPACING.sm,
    backgroundColor:  COLORS.primaryLight,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.primaryMid,
  },
  backBtn:     { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: COLORS.white, paddingHorizontal: SPACING.md, paddingVertical: 6, borderRadius: RADIUS.full, borderWidth: 1, borderColor: COLORS.primaryMid },
  backBtnText: { fontSize: TYPOGRAPHY.xs, color: COLORS.primaryDark, fontWeight: TYPOGRAPHY.semibold },
  brand:       { flexDirection: 'row', alignItems: 'center', gap: 5 },
  brandText:   { fontSize: TYPOGRAPHY.sm, fontWeight: TYPOGRAPHY.bold, color: COLORS.primaryDark },
  livePill:    { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: COLORS.white, paddingHorizontal: SPACING.sm, paddingVertical: 4, borderRadius: RADIUS.full, borderWidth: 1, borderColor: COLORS.primaryMid },
  liveDot:     { width: 6, height: 6, borderRadius: 3, backgroundColor: COLORS.primary },
  liveText:    { fontSize: TYPOGRAPHY.xs, fontWeight: TYPOGRAPHY.bold, color: COLORS.primaryDark },
});