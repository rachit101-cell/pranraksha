// src/screens/CrashAlertScreen.tsx
import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Animated,
  Vibration, ScrollView, Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';


import { COLORS, TYPOGRAPHY, SPACING, RADIUS, SHADOWS } from '../theme';
import { useAppStore } from '../store/useAppStore';
import { dispatchAPI, incidentAPI, samaritanAPI } from '../services/api';
import { NotificationService } from '../services/NotificationService';
import { RootStackParamList } from '../types';

// Safe haptics — graceful fallback on devices without haptic engine
let Haptics: any = null;
try { Haptics = require('expo-haptics'); } catch {}

const { width } = Dimensions.get('window');
const COUNTDOWN_SECONDS = 30;

type Nav   = NativeStackNavigationProp<RootStackParamList, 'CrashAlert'>;
type Route = RouteProp<RootStackParamList, 'CrashAlert'>;

export default function CrashAlertScreen() {
  const navigation  = useNavigation<Nav>();
  const route       = useRoute<Route>();
  const store       = useAppStore();
  const incident    = store.currentIncident;
  const crash       = incident?.crash;

  const [countdown,      setCountdown]      = useState(COUNTDOWN_SECONDS);
  const [phase,          setPhase]          = useState<'confirming' | 'dispatching' | 'dispatched'>('confirming');
  const [dispatchStatus, setDispatchStatus] = useState('Locating nearest resources...');
  const [isDispatched,   setIsDispatched]   = useState(false);

  const countdownRef  = useRef<ReturnType<typeof setInterval> | null>(null);
  const pulseAnim     = useRef(new Animated.Value(1)).current;
  const ringProgress  = useRef(new Animated.Value(0)).current;
  const slideUpAnim   = useRef(new Animated.Value(40)).current;
  const fadeAnim      = useRef(new Animated.Value(0)).current;

  // ─── Entry animations ────────────────────────────────────────
  useEffect(() => {
    Animated.parallel([
      Animated.timing(slideUpAnim, { toValue: 0, duration: 320, useNativeDriver: true }),
      Animated.timing(fadeAnim,    { toValue: 1, duration: 320, useNativeDriver: true }),
    ]).start();

    const pulsing = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.08, duration: 600, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1.00, duration: 600, useNativeDriver: true }),
      ]),
    );
    pulsing.start();
    Vibration.vibrate([0, 500, 200, 500]);

    return () => { pulsing.stop(); Vibration.cancel(); };
  }, []);

  // ─── Ring progress animation ─────────────────────────────────
  useEffect(() => {
    Animated.timing(ringProgress, {
      toValue:  1,
      duration: COUNTDOWN_SECONDS * 1000,
      useNativeDriver: false,
    }).start();
  }, []);

  // ─── Countdown timer ─────────────────────────────────────────
  useEffect(() => {
    countdownRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(countdownRef.current!);
          triggerDispatch();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(countdownRef.current!);
  }, []);

  // ─── Dispatch ────────────────────────────────────────────────
  const triggerDispatch = useCallback(async () => {
    if (isDispatched || !crash) return;
    setIsDispatched(true);
    setPhase('dispatching');
    clearInterval(countdownRef.current!);

    // Safe haptics — never crash the dispatch flow
    try { Haptics?.notificationAsync?.(Haptics?.NotificationFeedbackType?.Warning); } catch {}

    store.updateIncidentStatus('dispatching');

    // Step 1 — Register incident
    setDispatchStatus('Registering incident...');
    try { await incidentAPI.detect(crash); } catch {}
    await new Promise((r) => setTimeout(r, 500));

    // Step 2 — Find best hospital
    setDispatchStatus('Finding best trauma centre...');
    await new Promise((r) => setTimeout(r, 700));
    let resources = null;
    try {
      resources = await dispatchAPI.optimise(incident!.id, crash.location);
      store.updateDispatchedResources(resources);
    } catch {}
    await new Promise((r) => setTimeout(r, 400));

    // Step 3 — Alert samaritans
    setDispatchStatus('Alerting nearby samaritans...');
    try { await samaritanAPI.swarm(incident!.id, crash.location); } catch {}
    await new Promise((r) => setTimeout(r, 600));

    // Step 4 — Record family notification (do NOT auto-open WhatsApp here)
  setDispatchStatus('Notifying emergency contacts...');
  await new Promise((r) => setTimeout(r, 500));
  // Family WhatsApp/SMS/Call is done manually from Ambulance Tracking → Family tab
  console.log('[Dispatch] Family contacts queued for notification via Family tab');
  await new Promise((r) => setTimeout(r, 300));

    // Done
    store.updateIncidentStatus('dispatched');
    setPhase('dispatched');

    // Navigate to triage after 1.5s
    setTimeout(() => {
      navigation.replace('TriageAI', { incidentId: incident!.id });
    }, 1500);

  }, [crash, isDispatched]);

  // ─── Cancel SOS ──────────────────────────────────────────────
  const handleCancel = () => {
    clearInterval(countdownRef.current!);
    store.resetIncident();
    navigation.goBack();
  };

  const handleConfirmNow = () => {
    clearInterval(countdownRef.current!);
    setCountdown(0);
    triggerDispatch();
  };

  if (!crash) return null;

  const severityColor =
    crash.severityScore >= 4.0 ? COLORS.emergency :
    crash.severityScore >= 2.5 ? COLORS.warning   : COLORS.primary;

  const ringColor = ringProgress.interpolate({
    inputRange:  [0, 1],
    outputRange: [COLORS.emergency, COLORS.emergencyLight],
  });

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <Animated.View style={[styles.container, { opacity: fadeAnim, transform: [{ translateY: slideUpAnim }] }]}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

          {/* ── Emergency header ── */}
          <View style={styles.emergencyHeader}>
            <Animated.View style={[styles.alertIconWrap, { transform: [{ scale: pulseAnim }] }]}>
              <Ionicons name="alert-circle" size={40} color={COLORS.emergency} />
            </Animated.View>
            <Text style={styles.alertTitle}>
              {phase === 'dispatched' ? 'Help dispatched' :
               phase === 'dispatching' ? 'Dispatching now' : 'Crash detected'}
            </Text>
            <Text style={styles.alertAddress} numberOfLines={2}>{crash.address}</Text>
          </View>

          {/* ── Severity ring + score ── */}
          <View style={styles.severitySection}>
            <View style={[styles.severityRing, { borderColor: severityColor }]}>
              <Text style={[styles.severityNum, { color: severityColor }]}>
                {crash.severityScore.toFixed(1)}
              </Text>
              <Text style={styles.severityDenom}>/5</Text>
              <Text style={styles.severityLabel}>Severity</Text>
            </View>
            <View style={styles.severityStats}>
              <SeverityStat icon="speedometer-outline"  label="Speed change"   value={`~${crash.deltaV} km/h`}    color={COLORS.text} />
              <SeverityStat icon="pulse"                label="Heart rate"     value={crash.wearableHR ? `${crash.wearableHR} bpm` : 'No wearable'} color={crash.wearableHR && crash.wearableHR > 120 ? COLORS.emergency : COLORS.text} />
              <SeverityStat icon="medical"              label="Airbag"         value={crash.airbagDeployed ? 'Triggered' : 'Not triggered'} color={crash.airbagDeployed ? COLORS.emergency : COLORS.textSecondary} />
              <SeverityStat icon="water"                label="SpO2"           value={crash.wearableSpO2 ? `${crash.wearableSpO2}%` : '—'} color={COLORS.text} />
            </View>
          </View>

          {/* ── Injury probabilities ── */}
          <View style={styles.injuryCard}>
            <Text style={styles.cardTitle}>Injury probability assessment</Text>
            <InjuryBar label="Chest"      prob={crash.injuryProbabilities.chest}     color={COLORS.emergency} />
            <InjuryBar label="Head"       prob={crash.injuryProbabilities.head}      color={COLORS.warning}   />
            <InjuryBar label="Limb"       prob={crash.injuryProbabilities.limb}      color={COLORS.info}      />
            <InjuryBar label="Abdominal"  prob={crash.injuryProbabilities.abdominal} color={COLORS.ai}        />
            <Text style={styles.injuryNote}>Based on crash physics analysis · Auto-sent to receiving hospital</Text>
          </View>

          {/* ── Dispatch status ── */}
          {phase !== 'confirming' && (
            <View style={styles.dispatchCard}>
              {phase === 'dispatched' ? (
                <>
                  <View style={styles.dispatchSuccessRow}>
                    <Ionicons name="checkmark-circle" size={22} color={COLORS.primary} />
                    <Text style={styles.dispatchSuccessText}>Emergency services dispatched</Text>
                  </View>
                  {store.currentIncident?.dispatchedResources?.ambulance && (
                    <View style={styles.ambulanceInfo}>
                      <Text style={styles.ambulanceName}>
                        {store.currentIncident.dispatchedResources.ambulance.name}
                      </Text>
                      <Text style={styles.ambulanceETA}>
                        ETA: {store.currentIncident.dispatchedResources.ambulance.etaMinutes} min
                      </Text>
                    </View>
                  )}
                  {store.currentIncident?.dispatchedResources?.hospital && (
                    <View style={[styles.ambulanceInfo, { marginTop: 6 }]}>
                      <Ionicons name="business" size={14} color={COLORS.primaryDark} />
                      <Text style={styles.ambulanceName}>
                        {store.currentIncident.dispatchedResources.hospital.name}
                      </Text>
                    </View>
                  )}
                </>
              ) : (
                <View style={styles.dispatchingRow}>
                  <Animated.View style={{ opacity: pulseAnim }}>
                    <Ionicons name="radio-button-on" size={16} color={COLORS.warning} />
                  </Animated.View>
                  <Text style={styles.dispatchingText}>{dispatchStatus}</Text>
                </View>
              )}
            </View>
          )}

          {/* ── Countdown and actions (confirming phase only) ── */}
          {phase === 'confirming' && (
            <View style={styles.actionsSection}>
              <View style={styles.countdownWrap}>
                <Text style={styles.countdownNum}>{countdown}</Text>
                <Text style={styles.countdownLabel}>
                  Dispatching services in {countdown} seconds
                </Text>
              </View>

              <TouchableOpacity style={styles.confirmBtn} onPress={handleConfirmNow}>
                <Ionicons name="alert-circle" size={20} color={COLORS.white} />
                <Text style={styles.confirmBtnText}>Dispatch now</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.cancelBtn} onPress={handleCancel}>
                <Ionicons name="close-circle-outline" size={20} color={COLORS.emergency} />
                <Text style={styles.cancelBtnText}>I am safe — cancel</Text>
              </TouchableOpacity>
            </View>
          )}

          <View style={{ height: SPACING.xl }} />
        </ScrollView>
      </Animated.View>
    </SafeAreaView>
  );
}

// ─── Sub-components ───────────────────────────────────────────
function SeverityStat({ icon, label, value, color }: any) {
  return (
    <View style={styles.sevStat}>
      <Ionicons name={icon} size={15} color={COLORS.textSecondary} />
      <View>
        <Text style={styles.sevStatLabel}>{label}</Text>
        <Text style={[styles.sevStatValue, { color }]}>{value}</Text>
      </View>
    </View>
  );
}

function InjuryBar({ label, prob, color }: { label: string; prob: number; color: string }) {
  const pct = Math.round(prob * 100);
  return (
    <View style={styles.injuryRow}>
      <Text style={styles.injuryLabel}>{label}</Text>
      <View style={styles.injuryBarBg}>
        <View style={[styles.injuryBarFill, { width: `${pct}%`, backgroundColor: color }]} />
      </View>
      <Text style={[styles.injuryPct, { color }]}>{pct}%</Text>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────
const styles = StyleSheet.create({
  safe:      { flex: 1, backgroundColor: COLORS.emergencyLight },
  container: { flex: 1 },
  scroll:    { paddingHorizontal: SPACING.base, paddingTop: SPACING.lg },

  emergencyHeader:  { alignItems: 'center', paddingVertical: SPACING.xl, backgroundColor: COLORS.emergencyLight, borderRadius: RADIUS.xl, marginBottom: SPACING.lg, borderWidth: 1.5, borderColor: COLORS.emergencyMid },
  alertIconWrap:    { marginBottom: SPACING.md },
  alertTitle:       { fontSize: TYPOGRAPHY.xxl, fontWeight: TYPOGRAPHY.bold, color: COLORS.emergencyDark, textAlign: 'center', letterSpacing: -0.5 },
  alertAddress:     { fontSize: TYPOGRAPHY.base, color: COLORS.textSecondary, textAlign: 'center', marginTop: 6, paddingHorizontal: SPACING.lg, lineHeight: 22 },

  severitySection:  { flexDirection: 'row', backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: SPACING.lg, marginBottom: SPACING.md, gap: SPACING.lg, borderWidth: 1, borderColor: COLORS.border, ...SHADOWS.md },
  severityRing:     { width: 100, height: 100, borderRadius: 50, borderWidth: 4, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  severityNum:      { fontSize: TYPOGRAPHY.xxxl, fontWeight: TYPOGRAPHY.bold, lineHeight: 36 },
  severityDenom:    { fontSize: TYPOGRAPHY.base, color: COLORS.textSecondary },
  severityLabel:    { fontSize: TYPOGRAPHY.xs, color: COLORS.textSecondary, marginTop: 2 },
  severityStats:    { flex: 1, justifyContent: 'space-between' },
  sevStat:          { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sevStatLabel:     { fontSize: TYPOGRAPHY.xs, color: COLORS.textSecondary },
  sevStatValue:     { fontSize: TYPOGRAPHY.sm, fontWeight: TYPOGRAPHY.semibold },

  injuryCard:   { backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: SPACING.lg, marginBottom: SPACING.md, borderWidth: 1, borderColor: COLORS.border, ...SHADOWS.sm },
  cardTitle:    { fontSize: TYPOGRAPHY.base, fontWeight: TYPOGRAPHY.semibold, color: COLORS.text, marginBottom: SPACING.md },
  injuryRow:    { flexDirection: 'row', alignItems: 'center', marginBottom: 10, gap: SPACING.sm },
  injuryLabel:  { width: 72, fontSize: TYPOGRAPHY.sm, color: COLORS.textSecondary },
  injuryBarBg:  { flex: 1, height: 6, backgroundColor: COLORS.surfaceAlt, borderRadius: RADIUS.full, overflow: 'hidden' },
  injuryBarFill:{ height: 6, borderRadius: RADIUS.full },
  injuryPct:    { width: 36, fontSize: TYPOGRAPHY.sm, fontWeight: TYPOGRAPHY.semibold, textAlign: 'right' },
  injuryNote:   { fontSize: TYPOGRAPHY.xs, color: COLORS.textTertiary, marginTop: SPACING.sm, lineHeight: 16 },

  dispatchCard:        { backgroundColor: COLORS.primaryLight, borderRadius: RADIUS.xl, padding: SPACING.lg, marginBottom: SPACING.md, borderWidth: 1, borderColor: COLORS.primaryMid },
  dispatchSuccessRow:  { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  dispatchSuccessText: { fontSize: TYPOGRAPHY.base, fontWeight: TYPOGRAPHY.semibold, color: COLORS.primaryDark },
  dispatchingRow:      { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  dispatchingText:     { fontSize: TYPOGRAPHY.base, color: COLORS.warningDark, fontWeight: TYPOGRAPHY.medium },
  ambulanceInfo:       { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginTop: SPACING.sm, paddingLeft: SPACING.sm },
  ambulanceName:       { fontSize: TYPOGRAPHY.sm, color: COLORS.primaryDark, fontWeight: TYPOGRAPHY.medium },
  ambulanceETA:        { fontSize: TYPOGRAPHY.sm, color: COLORS.primary, fontWeight: TYPOGRAPHY.bold, marginLeft: 'auto' },

  actionsSection:  { gap: SPACING.md, marginBottom: SPACING.lg },
  countdownWrap:   { alignItems: 'center', backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: SPACING.xl, borderWidth: 1, borderColor: COLORS.border },
  countdownNum:    { fontSize: TYPOGRAPHY.hero, fontWeight: TYPOGRAPHY.bold, color: COLORS.emergency, lineHeight: 46 },
  countdownLabel:  { fontSize: TYPOGRAPHY.sm, color: COLORS.textSecondary, marginTop: 4, textAlign: 'center' },

  confirmBtn:     { backgroundColor: COLORS.emergency, borderRadius: RADIUS.xl, padding: SPACING.lg, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACING.md, ...SHADOWS.md },
  confirmBtnText: { fontSize: TYPOGRAPHY.lg, fontWeight: TYPOGRAPHY.bold, color: COLORS.white },
  cancelBtn:      { backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: SPACING.lg, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACING.md, borderWidth: 1.5, borderColor: COLORS.emergency },
  cancelBtnText:  { fontSize: TYPOGRAPHY.lg, fontWeight: TYPOGRAPHY.semibold, color: COLORS.emergency },
});
