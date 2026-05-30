// src/screens/HomeScreen.tsx  (SDK 54)
import React, { useEffect, useRef, useCallback, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Animated, Vibration, Platform, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation }  from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';

import { COLORS, TYPOGRAPHY, SPACING, RADIUS, SHADOWS } from '../theme';
import { buildIRADReport } from '../utils';
import { useAppStore }              from '../store/useAppStore';
import { CrashDetectorService }     from '../services/CrashDetectorService';
import { NotificationService }      from '../services/NotificationService';
import { WearableService } from '../services/WearableService';
import WearableCard from '../components/WearableCard';
import { dispatchAPI, samaritanAPI } from '../services/api';
import { CrashEvent, Incident, RootStackParamList } from '../types';

// Safe haptics import — graceful fallback if unavailable on device
let Haptics: any = null;
try { Haptics = require('expo-haptics'); } catch {}

type Nav = NativeStackNavigationProp<RootStackParamList, 'MainTabs'>;
function IRADRow({ label, value, highlight }: {
  label: string; value: string; highlight?: boolean;
}) {
  return (
    <View style={iradStyles.row}>
      <Text style={iradStyles.label}>{label}</Text>
      <Text style={[iradStyles.value, highlight && iradStyles.valueHighlight]}
        numberOfLines={1}
      >
        {value}
      </Text>
    </View>
  );
}

function InjuryChip({ label, pct, color }: {
  label: string; pct: number; color: string;
}) {
  return (
    <View style={[iradStyles.chip, { borderColor: color + '40', backgroundColor: color + '0F' }]}>
      <Text style={[iradStyles.chipPct, { color }]}>{pct}%</Text>
      <Text style={iradStyles.chipLabel}>{label}</Text>
    </View>
  );
}

const iradStyles = StyleSheet.create({
  row:            { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  label:          { fontSize: TYPOGRAPHY.sm, color: COLORS.textSecondary, flex: 1 },
  value:          { fontSize: TYPOGRAPHY.sm, fontWeight: TYPOGRAPHY.medium, color: COLORS.text, flex: 2, textAlign: 'right' },
  valueHighlight: { color: COLORS.primary, fontWeight: TYPOGRAPHY.bold, fontFamily: 'monospace' },
  chip:           { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: RADIUS.lg, borderWidth: 1 },
  chipPct:        { fontSize: TYPOGRAPHY.lg, fontWeight: TYPOGRAPHY.bold },
  chipLabel:      { fontSize: TYPOGRAPHY.xs, color: COLORS.textSecondary, marginTop: 2 },
});
export default function HomeScreen() {
  const navigation = useNavigation<Nav>();
  const store      = useAppStore();
  const [showIRADModal, setShowIRADModal] = useState(false);
  const [iradReport,    setIradReport]    = useState<any>(null);
  const monitorDotAnim = useRef(new Animated.Value(1)).current;

  // ─── Pulse dot animation ─────────────────────────────────────
  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(monitorDotAnim, { toValue: 0.25, duration: 900, useNativeDriver: true }),
        Animated.timing(monitorDotAnim, { toValue: 1.00, duration: 900, useNativeDriver: true }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, []);

  // ─── Boot crash detection ─────────────────────────────────────
  useEffect(() => {
    NotificationService.requestPermissions();
    CrashDetectorService.start();
    CrashDetectorService.onCrash(handleCrashDetected);

    // Simulate live monitoring updates every 5 s
    const speeds = [0, 22, 38, 55, 42, 60, 48, 0, 15, 30];
    const risks  = ['low','low','moderate','moderate','high','moderate','low','low','low','low'] as const;
    let tick = 0;
    const iv = setInterval(() => {
      tick = (tick + 1) % speeds.length;
      store.updateMonitoringData({
        currentSpeed:          speeds[tick],
        currentRiskLevel:      risks[tick],
        nearbySamaritanCount:  3,
        nearestTraumaKm:       2.1,
        nearestTraumaName:     'GH Trauma Centre',
      });
    }, 5000);

    return () => {
      clearInterval(iv);
      CrashDetectorService.removeAllListeners();
    };
  }, []);

  // Start wearable simulation + sync to store
  useEffect(() => {
    WearableService.start();
    WearableService.subscribe((vitals) => {
      store.updateWearable(vitals.hr, vitals.spo2, vitals.connected);
    });

    // Update wearable state based on speed
    const stateInterval = setInterval(() => {
      if (store.currentSpeed > 5) {
        WearableService.setDriving();
      } else {
        WearableService.setResting();
      }
    }, 5000);

    return () => {
      WearableService.stop();
      clearInterval(stateInterval);
    };
  }, []);

  // ─── Crash handler ────────────────────────────────────────────
  const handleCrashDetected = useCallback(async (crash: CrashEvent) => {
    WearableService.onCrashDetected();
    Vibration.vibrate([0, 400, 200, 400, 200, 400]);
    try { Haptics?.notificationAsync(Haptics.NotificationFeedbackType?.Error); } catch {}

    const incident: Incident = {
      id:        `INC-${Date.now()}`,
      crash,
      status:    'confirming',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    store.setCurrentIncident(incident);
    navigation.navigate('CrashAlert', { incidentId: incident.id });
  }, []);

  const handleManualSOS = () => {
    Alert.alert(
      'Confirm Emergency SOS',
      'This will immediately dispatch emergency services to your current location.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Send SOS', style: 'destructive', onPress: () => CrashDetectorService.simulateCrash() },
      ],
    );
  };

  const handleDemoTrigger = () => {
    Alert.alert(
      'Demo Mode',
      'Simulate a crash detection event for demonstration.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Simulate Crash', onPress: () => CrashDetectorService.simulateCrash() },
      ],
    );
  };

  const handleTriageDirect = () => {
    // Create a mock incident for direct triage testing
    const mockIncident = {
      id: `INC-TRIAGE-${Date.now()}`,
      crash: {
        id:            `EVT-TRIAGE-${Date.now()}`,
        detectedAt:    Date.now(),
        location:      { latitude: 13.0067, longitude: 80.2206 },
        address:       'NH-48 Guindy Flyover, Chennai',
        severityScore: 3.8,
        deltaV:        42,
        airbagDeployed: false,
        wearableHR:    141,
        wearableSpO2:  96,
        injuryProbabilities: {
          head: 0.34, chest: 0.67, abdominal: 0.18, limb: 0.55,
        },
        crashVector: {
          ax: 4.2, ay: -1.8, az: 3.1,
          gx: 2.1, gy: 0.4,  gz: -1.2,
          speed: 0, timestamp: Date.now(),
        },
      },
      status:    'dispatched' as const,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      dispatchedResources: {
        ambulance: {
          id: 'AMB-TN-204', name: 'Apollo Ambulance',
          callsign: 'TN-204', phone: '108',
          currentLocation: { latitude: 13.0167, longitude: 80.2280 },
          etaMinutes: 6, status: 'dispatched' as const,
        },
        hospital: {
          id: 'HOSP-001', name: 'GH Trauma Centre',
          address: 'Park Town, Chennai',
          location: { latitude: 13.0827, longitude: 80.2707 },
          distanceKm: 4.2, etaMinutes: 9, availableBeds: 3,
          specialisations: ['neuro_icu', 'cardiac_icu', 'general_surgery', 'ortho'],
          phone: '044-25305000', traumaBayReady: true,
          score: 0.87,
          reasoning: 'GH Trauma chosen: 4.2 km, neuro ICU available, 3 trauma beds free',
        },
        policeDispatched: true,
        bloodBankAlerted: {
          id: 'BB-001', name: 'Chennai Blood Bank',
          bloodType: 'B+', units: 4, distanceKm: 3.1,
        },
        samaritanCount: 2,
      },
    };

    store.setCurrentIncident(mockIncident);
    navigation.navigate('TriageAI', { incidentId: mockIncident.id });
  };

  const handleSamaritanDirect = () => {
    const mockAlert = {
      incidentId:           `INC-SAM-${Date.now()}`,
      distanceMeters:       280,
      address:              'NH-48 Guindy Flyover, Chennai',
      severityScore:        3.8,
      ambulanceEtaMinutes:  6,
      injuryTypes:          ['chest', 'limb'],
      firstAidInstructions: 'Apply firm pressure to any bleeding wounds. Keep person upright.',
    };
    store.setActiveAlert(mockAlert);
    navigation.navigate('Samaritan', { alert: mockAlert });
  };

  const riskCfg = {
    low:      { color: COLORS.primary,   bg: COLORS.primaryLight,   icon: 'checkmark-circle' as const,  label: 'Low' },
    moderate: { color: COLORS.warning,   bg: COLORS.warningLight,   icon: 'warning'          as const,  label: 'Moderate' },
    high:     { color: COLORS.emergency, bg: COLORS.emergencyLight, icon: 'alert-circle'     as const,  label: 'High' },
  };
  const risk = riskCfg[store.currentRiskLevel];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>

      {/* ── Top bar ── */}
      <View style={styles.topBar}>
        <View style={styles.topBarLeft}>
          <View style={styles.brandMark}>
            <Ionicons name="shield-checkmark" size={18} color={COLORS.primary} />
          </View>
          <Text style={styles.brandName}>PranRaksha</Text>
        </View>
        <View style={styles.topBarRight}>
          <Animated.View style={[styles.monitorDot, { opacity: monitorDotAnim }]} />
          <Text style={styles.monitorLabel}>Monitoring active</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* ── Hero card ── */}
        <View style={styles.heroCard}>
          <View style={styles.heroTop}>
            <View style={{ flex: 1 }}>
              <Text style={styles.heroGreeting}>
                Good {getGreeting()}, {store.userProfile.name.split(' ')[0]}
              </Text>
              <Text style={styles.heroSub}>Crash detector armed · Sensors active</Text>
            </View>
            <View style={[styles.riskBadge, { backgroundColor: risk.bg }]}>
              <Ionicons name={risk.icon} size={14} color={risk.color} />
              <Text style={[styles.riskBadgeText, { color: risk.color }]}>
                {risk.label} risk
              </Text>
            </View>
          </View>

          {/* Stats row */}
          <View style={styles.statsRow}>
            <StatItem icon="speedometer-outline" color={COLORS.textSecondary} value={`${store.currentSpeed} km/h`} label="Speed" />
            <View style={styles.statDiv} />
            <StatItem icon="heart-outline"       color={COLORS.emergency}     value={store.wearableHR ? `${store.wearableHR} bpm` : '—'}   label="Heart rate" />
            <View style={styles.statDiv} />
            <StatItem icon="medical-outline"     color={COLORS.info}          value={store.wearableSpO2 ? `${store.wearableSpO2}%` : '—'} label="SpO2" />
          </View>

        </View>

        {/* ── Fitbit Wearable Card ── */}
        <WearableCard />

        {/* ── SOS button ── */}
        <TouchableOpacity style={styles.sosBtn} onPress={handleManualSOS} activeOpacity={0.86}>
          <View style={styles.sosLeft}>
            <View style={styles.sosIconWrap}>
              <Ionicons name="alert-circle" size={24} color={COLORS.white} />
            </View>
            <View>
              <Text style={styles.sosTitle}>Emergency SOS</Text>
              <Text style={styles.sosSub}>Tap to dispatch immediately</Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={18} color="rgba(255,255,255,0.7)" />
        </TouchableOpacity>

        {/* ── Quick tiles ── */}
        <Text style={styles.sectionLabel}>Nearby resources</Text>
        <View style={styles.tilesRow}>
          <QuickTile
            icon="business-outline"
            label="Nearest trauma"
            value={store.nearestTraumaName ?? 'Searching...'}
            meta={store.nearestTraumaKm ? `${store.nearestTraumaKm} km away` : ''}
            color={COLORS.primary}
            bg={COLORS.primaryLight}
          />
          <QuickTile
            icon="people-outline"
            label="Samaritans"
            value={`${store.nearbySamaritanCount} certified`}
            meta="within 500m"
            color={COLORS.warning}
            bg={COLORS.warningLight}
          />
        </View>

        {/* ── Feature cards ── */}
        <Text style={styles.sectionLabel}>Active features</Text>

        <FeatureCard
          icon="pulse"           iconColor={COLORS.emergency} iconBg={COLORS.emergencyLight}
          title="AI triage ready"
          subtitle="Voice-first multilingual AI — 6 Indian languages"
          badge="Groq AI" badgeColor={COLORS.ai}
          onPress={handleTriageDirect}
        />
        <FeatureCard
          icon="car-sport"       iconColor={COLORS.ai}        iconBg={COLORS.aiLight}
          title="Samaritan mode"
          subtitle="Respond to nearby accidents · Level 2 certified"
          badge={`Level ${store.userProfile.samaritanLevel}`} badgeColor={COLORS.primary}
          onPress={handleSamaritanDirect}
        />
        <FeatureCard
          icon="map"             iconColor={COLORS.info}      iconBg={COLORS.infoLight}
          title="Risk heatmap"
          subtitle="Live blackspot overlay using MoRTH iRAD data"
          onPress={() => navigation.navigate('Monitor' as any)}
        />
        <FeatureCard
          icon="document-text"  iconColor={COLORS.primary}   iconBg={COLORS.primaryLight}
          title="iRAD auto-export"
          subtitle="Every incident auto-synced to CoERS RATH platform"
          badge="RATH" badgeColor={COLORS.primaryDark}
          onPress={() => {
            if (store.currentIncident) {
              const report = buildIRADReport(
                store.currentIncident.crash,
                store.currentIncident.triageMist,
              );
              setIradReport({
                ...report,
                address:  store.currentIncident.crash.address,
                severity: store.currentIncident.crash.severityScore,
                head:     Math.round(store.currentIncident.crash.injuryProbabilities.head  * 100),
                chest:    Math.round(store.currentIncident.crash.injuryProbabilities.chest * 100),
                limb:     Math.round(store.currentIncident.crash.injuryProbabilities.limb  * 100),
                time:     new Date(report.timestamp).toLocaleString(),
              });
              setShowIRADModal(true);
            } else {
              Alert.alert(
                'iRAD Auto-export',
                'Every crash detected by PranRaksha is automatically exported to CoERS RATH in iRAD format.\n\nSimulate a crash first to see a live export.',
                [
                  { text: 'Close',          style: 'cancel' },
                  { text: 'Simulate crash', onPress: () => CrashDetectorService.simulateCrash() },
                ],
              );
            }
          }}
        />

        {/* ── Demo button ── */}
        <TouchableOpacity style={styles.demoBtn} onPress={handleDemoTrigger} activeOpacity={0.85}>
          <Ionicons name="play-circle-outline" size={16} color={COLORS.ai} />
          <Text style={styles.demoText}>Demo: Simulate crash detection</Text>
        </TouchableOpacity>

        <View style={{ height: 80 }} />
      </ScrollView>
      {/* iRAD Export Modal */}
      {showIRADModal && iradReport && (
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>

            {/* Modal header */}
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderLeft}>
                <View style={styles.modalIconWrap}>
                  <Ionicons name="document-text" size={18} color={COLORS.primary} />
                </View>
                <View>
                  <Text style={styles.modalTitle}>iRAD Export</Text>
                  <Text style={styles.modalSub}>Submitted to CoERS RATH</Text>
                </View>
              </View>
              <TouchableOpacity
                style={styles.modalClose}
                onPress={() => setShowIRADModal(false)}
              >
                <Ionicons name="close" size={18} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            {/* Submitted badge */}
            <View style={styles.submittedBadge}>
              <Ionicons name="checkmark-circle" size={14} color={COLORS.primaryDark} />
              <Text style={styles.submittedText}>
                Auto-submitted to CoERS RATH platform
              </Text>
            </View>

            {/* Report rows */}
            <View style={styles.reportCard}>
              <IRADRow label="Incident ID" value={iradReport.incident_id}   highlight />
              <IRADRow label="Location"    value={iradReport.address}                  />
              <IRADRow label="Timestamp"   value={iradReport.time}                     />
              <IRADRow label="Severity"    value={`${iradReport.severity} / 5`}        />
              <IRADRow label="Road type"   value={iradReport.road_type ?? 'Highway'}   />
            </View>

            {/* Injury probabilities */}
            <Text style={styles.sectionMini}>Injury probabilities</Text>
            <View style={styles.injuryRow}>
              <InjuryChip label="Head"  pct={iradReport.head}  color={COLORS.warning}   />
              <InjuryChip label="Chest" pct={iradReport.chest} color={COLORS.emergency} />
              <InjuryChip label="Limb"  pct={iradReport.limb}  color={COLORS.info}      />
            </View>

            {/* Format badge */}
            <View style={styles.formatRow}>
              <Ionicons name="code-slash" size={13} color={COLORS.textTertiary} />
              <Text style={styles.formatText}>
                Format: iRAD v2.1 · Schema: MoRTH IISC standard
              </Text>
            </View>

            {/* Close button */}
            <TouchableOpacity
              style={styles.modalBtn}
              onPress={() => setShowIRADModal(false)}
            >
              <Text style={styles.modalBtnText}>Close</Text>
            </TouchableOpacity>

          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

// ─── Helpers ─────────────────────────────────────────────────
function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
}

// ─── Sub-components ───────────────────────────────────────────
function StatItem({ icon, color, value, label }: any) {
  return (
    <View style={styles.statItem}>
      <Ionicons name={icon} size={17} color={color} />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function QuickTile({ icon, label, value, meta, color, bg }: any) {
  return (
    <View style={[styles.quickTile, { backgroundColor: bg }]}>
      <Ionicons name={icon} size={20} color={color} />
      <Text style={[styles.quickTileValue, { color }]} numberOfLines={1}>{value}</Text>
      <Text style={styles.quickTileLabel}>{label}</Text>
      {meta ? <Text style={styles.quickTileMeta}>{meta}</Text> : null}
    </View>
  );
}

function FeatureCard({ icon, iconColor, iconBg, title, subtitle, badge, badgeColor, onPress }: any) {
  return (
    <TouchableOpacity style={styles.featureCard} onPress={onPress} activeOpacity={0.85}>
      <View style={[styles.featureIcon, { backgroundColor: iconBg }]}>
        <Ionicons name={icon} size={20} color={iconColor} />
      </View>
      <View style={styles.featureBody}>
        <View style={styles.featureTitleRow}>
          <Text style={styles.featureTitle}>{title}</Text>
          {badge && (
            <View style={[styles.featureBadge, { backgroundColor: (badgeColor ?? COLORS.primary) + '1A' }]}>
              <Text style={[styles.featureBadgeText, { color: badgeColor ?? COLORS.primary }]}>{badge}</Text>
            </View>
          )}
        </View>
        <Text style={styles.featureSub} numberOfLines={2}>{subtitle}</Text>
      </View>
      <Ionicons name="chevron-forward" size={16} color={COLORS.textTertiary} />
    </TouchableOpacity>
  );
}

// ─── Styles ───────────────────────────────────────────────────
const styles = StyleSheet.create({
  safe:   { flex: 1, backgroundColor: COLORS.background },
  scroll: { paddingHorizontal: SPACING.base, paddingTop: SPACING.sm },

  topBar:       { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: SPACING.base, paddingVertical: SPACING.md, borderBottomWidth: 1, borderBottomColor: COLORS.border, backgroundColor: COLORS.white },
  topBarLeft:   { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  topBarRight:  { flexDirection: 'row', alignItems: 'center', gap: 6 },
  brandMark:    { width: 32, height: 32, borderRadius: 10, backgroundColor: COLORS.primaryLight, justifyContent: 'center', alignItems: 'center' },
  brandName:    { fontSize: TYPOGRAPHY.lg, fontWeight: TYPOGRAPHY.bold, color: COLORS.text, letterSpacing: -0.3 },
  monitorDot:   { width: 7, height: 7, borderRadius: 4, backgroundColor: COLORS.primary },
  monitorLabel: { fontSize: TYPOGRAPHY.xs, fontWeight: TYPOGRAPHY.medium, color: COLORS.primaryDark },

  heroCard:     { backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: SPACING.lg, marginVertical: SPACING.md, borderWidth: 1, borderColor: COLORS.border, ...SHADOWS.md },
  heroTop:      { flexDirection: 'row', alignItems: 'flex-start', marginBottom: SPACING.lg, gap: SPACING.md },
  heroGreeting: { fontSize: TYPOGRAPHY.xl, fontWeight: TYPOGRAPHY.bold, color: COLORS.text, letterSpacing: -0.4 },
  heroSub:      { fontSize: TYPOGRAPHY.sm, color: COLORS.textSecondary, marginTop: 3 },
  riskBadge:    { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: SPACING.md, paddingVertical: 6, borderRadius: RADIUS.full, flexShrink: 0 },
  riskBadgeText:{ fontSize: TYPOGRAPHY.sm, fontWeight: TYPOGRAPHY.semibold },

  statsRow:  { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, padding: SPACING.md },
  statItem:  { flex: 1, alignItems: 'center', gap: 4 },
  statDiv:   { width: 1, height: 36, backgroundColor: COLORS.border },
  statValue: { fontSize: TYPOGRAPHY.md, fontWeight: TYPOGRAPHY.semibold, color: COLORS.text, marginTop: 4 },
  statLabel: { fontSize: TYPOGRAPHY.xs, color: COLORS.textSecondary },

  wearableRow:  { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: COLORS.primaryLight, borderRadius: RADIUS.md, paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, marginTop: SPACING.md },
  wearableText: { fontSize: TYPOGRAPHY.sm, color: COLORS.primaryDark, fontWeight: TYPOGRAPHY.medium },

  sosBtn:     { backgroundColor: COLORS.emergency, borderRadius: RADIUS.xl, padding: SPACING.lg, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: SPACING.lg, ...SHADOWS.md },
  sosLeft:    { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  sosIconWrap:{ width: 44, height: 44, borderRadius: RADIUS.md, backgroundColor: 'rgba(255,255,255,0.20)', justifyContent: 'center', alignItems: 'center' },
  sosTitle:   { fontSize: TYPOGRAPHY.lg, fontWeight: TYPOGRAPHY.bold, color: COLORS.white },
  sosSub:     { fontSize: TYPOGRAPHY.sm, color: 'rgba(255,255,255,0.75)', marginTop: 2 },

  sectionLabel: { fontSize: TYPOGRAPHY.xs, fontWeight: TYPOGRAPHY.semibold, color: COLORS.textSecondary, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: SPACING.md, marginTop: SPACING.sm },

  tilesRow:      { flexDirection: 'row', gap: SPACING.md, marginBottom: SPACING.lg },
  quickTile:     { flex: 1, borderRadius: RADIUS.lg, padding: SPACING.md, gap: 4, ...SHADOWS.sm },
  quickTileValue:{ fontSize: TYPOGRAPHY.base, fontWeight: TYPOGRAPHY.bold, marginTop: SPACING.sm },
  quickTileLabel:{ fontSize: TYPOGRAPHY.xs, color: COLORS.textSecondary },
  quickTileMeta: { fontSize: TYPOGRAPHY.xs, color: COLORS.textTertiary },

  featureCard:     { backgroundColor: COLORS.white, borderRadius: RADIUS.lg, padding: SPACING.md, flexDirection: 'row', alignItems: 'center', gap: SPACING.md, marginBottom: SPACING.md, borderWidth: 1, borderColor: COLORS.border, ...SHADOWS.sm },
  featureIcon:     { width: 44, height: 44, borderRadius: RADIUS.md, justifyContent: 'center', alignItems: 'center', flexShrink: 0 },
  featureBody:     { flex: 1 },
  featureTitleRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginBottom: 3, flexWrap: 'wrap' },
  featureTitle:    { fontSize: TYPOGRAPHY.base, fontWeight: TYPOGRAPHY.semibold, color: COLORS.text },
  featureSub:      { fontSize: TYPOGRAPHY.sm, color: COLORS.textSecondary, lineHeight: 18 },
  featureBadge:    { paddingHorizontal: 7, paddingVertical: 2, borderRadius: RADIUS.full },
  featureBadgeText:{ fontSize: TYPOGRAPHY.xs, fontWeight: TYPOGRAPHY.semibold },

  modalOverlay:    { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: SPACING.base, zIndex: 999 },
  modalCard:       { backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: SPACING.lg, width: '100%', ...SHADOWS.lg },
  modalHeader:     { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: SPACING.md },
  modalHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  modalIconWrap:   { width: 42, height: 42, borderRadius: RADIUS.md, backgroundColor: COLORS.primaryLight, justifyContent: 'center', alignItems: 'center' },
  modalTitle:      { fontSize: TYPOGRAPHY.lg, fontWeight: TYPOGRAPHY.bold, color: COLORS.text },
  modalSub:        { fontSize: TYPOGRAPHY.xs, color: COLORS.textSecondary, marginTop: 2 },
  modalClose:      { width: 32, height: 32, borderRadius: RADIUS.full, backgroundColor: COLORS.surface, justifyContent: 'center', alignItems: 'center' },
  submittedBadge:  { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, backgroundColor: COLORS.primaryLight, borderRadius: RADIUS.md, paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, marginBottom: SPACING.md, borderWidth: 1, borderColor: COLORS.primaryMid },
  submittedText:   { fontSize: TYPOGRAPHY.sm, color: COLORS.primaryDark, fontWeight: TYPOGRAPHY.medium },
  reportCard:      { backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, paddingHorizontal: SPACING.md, marginBottom: SPACING.md },
  sectionMini:     { fontSize: TYPOGRAPHY.xs, fontWeight: TYPOGRAPHY.semibold, color: COLORS.textSecondary, textTransform: 'uppercase', letterSpacing: 0.7, marginBottom: SPACING.sm },
  injuryRow:       { flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.md },
  formatRow:       { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: SPACING.md },
  formatText:      { fontSize: TYPOGRAPHY.xs, color: COLORS.textTertiary },
  modalBtn:        { backgroundColor: COLORS.primary, borderRadius: RADIUS.lg, padding: SPACING.md, alignItems: 'center' },
  modalBtnText:    { fontSize: TYPOGRAPHY.base, fontWeight: TYPOGRAPHY.bold, color: COLORS.white },

  demoBtn:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACING.sm, backgroundColor: COLORS.aiLight, borderRadius: RADIUS.lg, padding: SPACING.md, marginTop: SPACING.sm, borderWidth: 1, borderColor: COLORS.aiMid },
  demoText: { fontSize: TYPOGRAPHY.sm, color: COLORS.ai, fontWeight: TYPOGRAPHY.medium },
});
