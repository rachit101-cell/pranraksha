// src/screens/LoginSelectionScreen.tsx
import React, { useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  Animated, Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS, SHADOWS } from '../theme';
import { RootStackParamList } from '../types';

type Nav = NativeStackNavigationProp<RootStackParamList, 'LoginSelection'>;
const { height } = Dimensions.get('window');

export default function LoginSelectionScreen() {
  const navigation = useNavigation<Nav>();

  const fadeAnim    = useRef(new Animated.Value(0)).current;
  const slide1Anim  = useRef(new Animated.Value(40)).current;
  const slide2Anim  = useRef(new Animated.Value(60)).current;
  const logoAnim    = useRef(new Animated.Value(0.8)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim,   { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.spring(logoAnim,   { toValue: 1, useNativeDriver: true, tension: 60, friction: 8 }),
      Animated.timing(slide1Anim, { toValue: 0, duration: 500, delay: 200, useNativeDriver: true }),
      Animated.timing(slide2Anim, { toValue: 0, duration: 500, delay: 350, useNativeDriver: true }),
    ]).start();
  }, []);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <Animated.View style={[styles.container, { opacity: fadeAnim }]}>

        {/* Logo + branding */}
        <Animated.View style={[styles.logoSection, { transform: [{ scale: logoAnim }] }]}>
          <View style={styles.logoRing}>
            <Ionicons name="shield-checkmark" size={44} color={COLORS.primary} />
          </View>
          <Text style={styles.appName}>PranRaksha</Text>
          <Text style={styles.tagline}>AI Emergency Response Co-pilot</Text>
          <View style={styles.tagBadge}>
            <Ionicons name="ribbon" size={12} color={COLORS.primaryDark} />
            <Text style={styles.tagBadgeText}>IIT Madras CoERS Hackathon 2026</Text>
          </View>
        </Animated.View>

        {/* Role selection */}
        <View style={styles.cardsSection}>
          <Text style={styles.selectLabel}>Select your role to continue</Text>

          {/* User Login */}
          <Animated.View style={{ transform: [{ translateY: slide1Anim }], opacity: fadeAnim }}>
            <TouchableOpacity
              style={styles.roleCard}
              onPress={() => navigation.navigate('MainTabs')}
              activeOpacity={0.88}
            >
              <View style={[styles.roleIconWrap, { backgroundColor: COLORS.emergencyLight }]}>
                <Ionicons name="person" size={28} color={COLORS.emergency} />
              </View>
              <View style={styles.roleInfo}>
                <Text style={styles.roleTitle}>User Login</Text>
                <Text style={styles.roleSub}>
                  Driver / Citizen · Crash detection, AI triage, emergency dispatch
                </Text>
                <View style={styles.roleFeatures}>
                  <FeaturePill icon="shield-checkmark" label="Crash detection" />
                  <FeaturePill icon="pulse"            label="AI triage"       />
                  <FeaturePill icon="car-sport"        label="Samaritan mode"  />
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color={COLORS.textTertiary} />
            </TouchableOpacity>
          </Animated.View>

          {/* Hospital Login */}
          <Animated.View style={{ transform: [{ translateY: slide2Anim }], opacity: fadeAnim }}>
            <TouchableOpacity
              style={[styles.roleCard, styles.roleCardHospital]}
              onPress={() => navigation.navigate('HospitalApp')}
              activeOpacity={0.88}
            >
              <View style={[styles.roleIconWrap, { backgroundColor: COLORS.primaryLight }]}>
                <Ionicons name="business" size={28} color={COLORS.primary} />
              </View>
              <View style={styles.roleInfo}>
                <Text style={styles.roleTitle}>Hospital / Trauma Centre</Text>
                <Text style={styles.roleSub}>
                  Emergency staff · Incoming alerts, trauma prep, live tracking
                </Text>
                <View style={styles.roleFeatures}>
                  <FeaturePill icon="alert-circle"     label="Live alerts"   color={COLORS.primary} />
                  <FeaturePill icon="map"              label="Amb. tracking" color={COLORS.primary} />
                  <FeaturePill icon="document-text"    label="MIST report"   color={COLORS.primary} />
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color={COLORS.textTertiary} />
            </TouchableOpacity>
          </Animated.View>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Ionicons name="lock-closed" size={13} color={COLORS.textTertiary} />
          <Text style={styles.footerText}>
            Secured · CoERS RATH integrated · iRAD compliant
          </Text>
        </View>

      </Animated.View>
    </SafeAreaView>
  );
}

function FeaturePill({ icon, label, color = COLORS.emergency }: any) {
  return (
    <View style={[styles.pill, { backgroundColor: color + '12' }]}>
      <Ionicons name={icon} size={10} color={color} />
      <Text style={[styles.pillText, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe:      { flex: 1, backgroundColor: COLORS.background },
  container: { flex: 1, paddingHorizontal: SPACING.base },

  logoSection: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: SPACING.sm },
  logoRing:    { width: 88, height: 88, borderRadius: 24, backgroundColor: COLORS.primaryLight, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: COLORS.primaryMid, ...SHADOWS.md },
  appName:     { fontSize: 32, fontWeight: TYPOGRAPHY.bold, color: COLORS.text, letterSpacing: -0.8, marginTop: SPACING.sm },
  tagline:     { fontSize: TYPOGRAPHY.base, color: COLORS.textSecondary, textAlign: 'center' },
  tagBadge:    { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: COLORS.primaryLight, paddingHorizontal: SPACING.md, paddingVertical: 5, borderRadius: RADIUS.full, marginTop: 4 },
  tagBadgeText:{ fontSize: TYPOGRAPHY.xs, color: COLORS.primaryDark, fontWeight: TYPOGRAPHY.medium },

  cardsSection: { gap: SPACING.md, paddingBottom: SPACING.xl },
  selectLabel:  { fontSize: TYPOGRAPHY.xs, fontWeight: TYPOGRAPHY.semibold, color: COLORS.textSecondary, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 4, textAlign: 'center' },

  roleCard:         { backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: SPACING.lg, flexDirection: 'row', alignItems: 'center', gap: SPACING.md, borderWidth: 1, borderColor: COLORS.border, ...SHADOWS.md },
  roleCardHospital: { borderColor: COLORS.primaryMid, borderWidth: 1.5 },
  roleIconWrap:     { width: 56, height: 56, borderRadius: RADIUS.lg, justifyContent: 'center', alignItems: 'center', flexShrink: 0 },
  roleInfo:         { flex: 1 },
  roleTitle:        { fontSize: TYPOGRAPHY.lg, fontWeight: TYPOGRAPHY.bold, color: COLORS.text, marginBottom: 3 },
  roleSub:          { fontSize: TYPOGRAPHY.sm, color: COLORS.textSecondary, lineHeight: 18, marginBottom: SPACING.sm },
  roleFeatures:     { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  pill:             { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 7, paddingVertical: 3, borderRadius: RADIUS.full },
  pillText:         { fontSize: 10, fontWeight: TYPOGRAPHY.semibold },

  footer:     { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingBottom: SPACING.lg },
  footerText: { fontSize: TYPOGRAPHY.xs, color: COLORS.textTertiary },
});
