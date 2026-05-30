// src/screens/SamaritanScreen.tsx  (Expo Go compatible)
import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Animated, Linking, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';

import { COLORS, TYPOGRAPHY, SPACING, RADIUS, SHADOWS } from '../theme';
import { useAppStore } from '../store/useAppStore';
import { RootStackParamList } from '../types';
import MapView, { Marker } from 'react-native-maps';

let Haptics: any = null;
try { Haptics = require('expo-haptics'); } catch {}

type Nav   = NativeStackNavigationProp<RootStackParamList, 'Samaritan'>;
type Route = RouteProp<RootStackParamList, 'Samaritan'>;

const FIRST_AID: Record<string, { title: string; steps: string[]; icon: string; color: string }> = {
  chest: {
    title: 'Chest injury — breathing difficulty',
    icon: 'fitness', color: COLORS.emergency,
    steps: [
      'Keep the person sitting upright — do NOT lay them flat',
      'Loosen any tight clothing around chest and neck',
      'If breathing stops, begin CPR immediately',
      'Stay calm and reassure them — help is coming',
      'Monitor breathing continuously until ambulance arrives',
    ],
  },
  head: {
    title: 'Head / neck injury',
    icon: 'body', color: COLORS.warning,
    steps: [
      'Do NOT move the person unless in immediate danger',
      'Keep head and neck perfectly still — do not rotate',
      'Apply gentle pressure to any scalp bleeding with cloth',
      'If unconscious but breathing — do not move',
      'Monitor consciousness level continuously',
    ],
  },
  limb: {
    title: 'Limb injury — bleeding control',
    icon: 'hand-left', color: COLORS.info,
    steps: [
      'Apply firm direct pressure on any bleeding wound',
      'Use cloth, clothing — anything available',
      'Maintain pressure continuously — do not lift to check',
      'If fracture suspected — do not straighten the limb',
      'Elevate the injured limb above heart level if possible',
    ],
  },
  general: {
    title: 'General accident — first response',
    icon: 'medical', color: COLORS.primary,
    steps: [
      'Ensure your own safety — turn on hazard lights',
      'Call out to victim — check for consciousness',
      'Check for breathing — look for chest rise',
      'Do not give anything by mouth',
      'Keep the person warm and calm until help arrives',
    ],
  },
};

export default function SamaritanScreen() {
  const navigation = useNavigation<Nav>();
  const route      = useRoute<Route>();
  const store      = useAppStore();
  const alert      = route.params?.alert ?? store.activeAlert;

  const [accepted,    setAccepted]    = useState(false);
  const [stepIndex,   setStepIndex]   = useState(0);
  const [allDone,     setAllDone]     = useState(false);

  const slideAnim = useRef(new Animated.Value(50)).current;
  const fadeAnim  = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  const primaryInjury = alert?.injuryTypes?.[0] ?? 'general';
  const guide = FIRST_AID[primaryInjury] ?? FIRST_AID.general;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(slideAnim, { toValue: 0, useNativeDriver: true, tension: 80, friction: 10 }),
      Animated.timing(fadeAnim,  { toValue: 1, duration: 300, useNativeDriver: true }),
    ]).start();
    try { Haptics?.notificationAsync(Haptics.NotificationFeedbackType?.Warning); } catch {}
  }, []);

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.03, duration: 700, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1.00, duration: 700, useNativeDriver: true }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, []);

  const handleAccept  = () => { setAccepted(true); try { Haptics?.impactAsync(); } catch {} };
  const handleDecline = () => { store.setActiveAlert(null); navigation.goBack(); };

  const handleNavigate = () => {
    const lat = 13.0067, lng = 80.2206;
    const url = Platform.OS === 'ios'
      ? `maps://app?daddr=${lat},${lng}`
      : `geo:${lat},${lng}?q=${lat},${lng}(Accident+Scene)`;
    Linking.openURL(url).catch(() =>
      Linking.openURL(`https://maps.google.com/maps?daddr=${lat},${lng}`),
    );
  };

  const nextStep = () => {
    if (stepIndex < guide.steps.length - 1) setStepIndex(stepIndex + 1);
    else setAllDone(true);
  };

  if (!alert) return null;

  const distanceText = alert.distanceMeters < 1000
    ? `${Math.round(alert.distanceMeters)} m away`
    : `${(alert.distanceMeters / 1000).toFixed(1)} km away`;

  const severityColor =
    alert.severityScore >= 4 ? COLORS.emergency :
    alert.severityScore >= 2.5 ? COLORS.warning : COLORS.primary;
  const severityLabel =
    alert.severityScore >= 4 ? 'Critical' :
    alert.severityScore >= 2.5 ? 'Moderate' : 'Minor';

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <Animated.View style={[{ flex: 1 }, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

          {/* Alert header */}
          <Animated.View style={[styles.alertHeader, { transform: [{ scale: pulseAnim }] }]}>
            <View style={styles.alertLeft}>
              <View style={styles.alertIconRing}>
                <Ionicons name="people" size={24} color={COLORS.warningDark} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.alertTitle}>Accident nearby</Text>
                <Text style={styles.alertAddress} numberOfLines={2}>
                  {alert.address ?? 'NH-48 Guindy Flyover, Chennai'}
                </Text>
              </View>
            </View>
            <TouchableOpacity onPress={handleDecline} style={styles.closeBtn}>
              <Ionicons name="close" size={18} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </Animated.View>

          {/* Stats */}
          <View style={styles.statsRow}>
            <StatChip icon="locate"  label="Distance"  value={distanceText}                             color={COLORS.info}      />
            <StatChip icon="warning" label="Severity"  value={severityLabel}                            color={severityColor}    />
            <StatChip icon="car"     label="Ambulance" value={`${alert.ambulanceEtaMinutes} min`}       color={COLORS.primary}   />
          </View>

          {/* Samaritan level */}
          <View style={styles.levelBanner}>
            <Ionicons name="ribbon" size={15} color={COLORS.ai} />
            <Text style={styles.levelText}>
              Samaritan Level {store.userProfile.samaritanLevel}
              {store.userProfile.certifiedFirstAider ? ' · First-aid certified' : ''}
            </Text>
          </View>

          {!accepted ? (
            <>
              {/* Map */}
              <View style={styles.mapContainer}>
                <MapView
                  style={styles.miniMap}
                  initialRegion={{
                    latitude:       13.0067,
                    longitude:      80.2206,
                    latitudeDelta:  0.001,
                    longitudeDelta: 0.001,
                  }}
                  scrollEnabled={false}
                  zoomEnabled={false}
                  pitchEnabled={false}
                  rotateEnabled={false}
                >
                  <Marker
                    coordinate={{ latitude: 13.0067, longitude: 80.2206 }}
                    title="Accident scene"
                    description={alert.address ?? 'NH-48 Guindy Flyover'}
                    anchor={{ x: 0.5, y: 0.5 }}
                  >
                    <View style={styles.crashPin}>
                      <Ionicons name="alert-circle" size={24} color={COLORS.emergency} />
                    </View>
                  </Marker>
                </MapView>
              </View>

              {/* Navigate button */}
              <TouchableOpacity style={styles.navigateBtn} onPress={handleNavigate}>
                <Ionicons name="navigate" size={16} color={COLORS.primary} />
                <Text style={styles.navigateBtnText}>Open in Maps — {distanceText}</Text>
              </TouchableOpacity>

              {/* First aid preview */}
              <View style={[styles.firstAidPreview, { borderLeftColor: guide.color }]}>
                <View style={styles.firstAidPreviewRow}>
                  <Ionicons name={guide.icon as any} size={15} color={guide.color} />
                  <Text style={[styles.firstAidPreviewTitle, { color: guide.color }]}>{guide.title}</Text>
                </View>
                <Text style={styles.firstAidPreviewStep}>{guide.steps[0]}</Text>
              </View>

              {/* Context */}
              <View style={styles.contextCard}>
                <Ionicons name="time-outline" size={15} color={COLORS.textSecondary} />
                <Text style={styles.contextText}>
                  You can reach the scene before the ambulance. Your help in the next {alert.ambulanceEtaMinutes} minutes is critical.
                </Text>
              </View>

              {/* Actions */}
              <TouchableOpacity style={styles.acceptBtn} onPress={handleAccept}>
                <Ionicons name="checkmark-circle" size={22} color={COLORS.white} />
                <Text style={styles.acceptBtnText}>I am responding</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.declineBtn} onPress={handleDecline}>
                <Text style={styles.declineBtnText}>Cannot respond right now</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              {/* Responding banner */}
              <View style={styles.respondingBanner}>
                <Ionicons name="checkmark-circle" size={18} color={COLORS.primaryDark} />
                <Text style={styles.respondingText}>You are responding · Navigate to scene</Text>
              </View>

              {/* Navigate CTA */}
              <TouchableOpacity style={styles.navigateCTA} onPress={handleNavigate}>
                <View style={styles.navigateCTALeft}>
                  <View style={styles.navigateCTAIcon}>
                    <Ionicons name="navigate" size={20} color={COLORS.white} />
                  </View>
                  <View>
                    <Text style={styles.navigateCTATitle}>Navigate to scene</Text>
                    <Text style={styles.navigateCTASub}>{distanceText}</Text>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={16} color={COLORS.white} />
              </TouchableOpacity>

              {/* Step guide */}
              <Text style={styles.sectionLabel}>Step-by-step first aid</Text>
              <View style={styles.guideHeader}>
                <View style={[styles.guideIconWrap, { backgroundColor: guide.color + '18' }]}>
                  <Ionicons name={guide.icon as any} size={20} color={guide.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.guideTitle}>{guide.title}</Text>
                  <Text style={styles.guideProgress}>Step {stepIndex + 1} of {guide.steps.length}</Text>
                </View>
              </View>

              {/* Progress bar */}
              <View style={styles.progressBg}>
                <View style={[styles.progressFill, {
                  width: `${((stepIndex + 1) / guide.steps.length) * 100}%`,
                  backgroundColor: guide.color,
                }]} />
              </View>

              {!allDone ? (
                <View style={[styles.stepCard, { borderLeftColor: guide.color }]}>
                  <Text style={styles.stepNum}>Step {stepIndex + 1}</Text>
                  <Text style={styles.stepText}>{guide.steps[stepIndex]}</Text>
                  <TouchableOpacity
                    style={[styles.nextBtn, { backgroundColor: guide.color }]}
                    onPress={nextStep}
                  >
                    <Text style={styles.nextBtnText}>
                      {stepIndex < guide.steps.length - 1 ? 'Next step' : 'All done'}
                    </Text>
                    <Ionicons name="arrow-forward" size={16} color={COLORS.white} />
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={[styles.stepCard, { borderLeftColor: COLORS.primary, backgroundColor: COLORS.primaryLight }]}>
                  <Ionicons name="checkmark-circle" size={26} color={COLORS.primary} />
                  <Text style={[styles.stepText, { color: COLORS.primaryDark, marginTop: 8 }]}>
                    Excellent work. Keep the person calm. The ambulance is on its way.
                  </Text>
                </View>
              )}

              {/* All steps list */}
              <Text style={[styles.sectionLabel, { marginTop: SPACING.lg }]}>All steps</Text>
              {guide.steps.map((step, i) => (
                <View key={i} style={styles.allStepRow}>
                  <View style={[styles.allStepNum, { backgroundColor: i <= stepIndex ? guide.color : COLORS.surfaceAlt }]}>
                    {i < stepIndex
                      ? <Ionicons name="checkmark" size={12} color={COLORS.white} />
                      : <Text style={[styles.allStepNumText, { color: i <= stepIndex ? COLORS.white : COLORS.textTertiary }]}>{i + 1}</Text>
                    }
                  </View>
                  <Text style={[styles.allStepText, { opacity: i <= stepIndex ? 1 : 0.45 }]}>{step}</Text>
                </View>
              ))}
            </>
          )}

          <View style={{ height: 60 }} />
        </ScrollView>
      </Animated.View>
    </SafeAreaView>
  );
}

function StatChip({ icon, label, value, color }: any) {
  return (
    <View style={[styles.statChip, { borderColor: color + '40', backgroundColor: color + '0F' }]}>
      <Ionicons name={icon} size={14} color={color} />
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe:   { flex: 1, backgroundColor: COLORS.background },
  scroll: { paddingHorizontal: SPACING.base, paddingTop: SPACING.md },

  alertHeader:  { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', backgroundColor: COLORS.warningLight, borderRadius: RADIUS.xl, padding: SPACING.lg, marginBottom: SPACING.md, borderWidth: 1.5, borderColor: COLORS.warning + '70' },
  alertLeft:    { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, flex: 1 },
  alertIconRing:{ width: 48, height: 48, borderRadius: RADIUS.xl, backgroundColor: COLORS.warning + '25', justifyContent: 'center', alignItems: 'center', flexShrink: 0 },
  alertTitle:   { fontSize: TYPOGRAPHY.lg, fontWeight: TYPOGRAPHY.bold, color: COLORS.warningDark },
  alertAddress: { fontSize: TYPOGRAPHY.sm, color: COLORS.textSecondary, marginTop: 2, lineHeight: 18 },
  closeBtn:     { width: 30, height: 30, borderRadius: RADIUS.full, backgroundColor: COLORS.white, justifyContent: 'center', alignItems: 'center' },

  statsRow: { flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.md },
  statChip: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: SPACING.md, borderRadius: RADIUS.lg, borderWidth: 1 },
  statValue:{ fontSize: TYPOGRAPHY.sm, fontWeight: TYPOGRAPHY.bold },
  statLabel:{ fontSize: TYPOGRAPHY.xs, color: COLORS.textSecondary },

  levelBanner: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, backgroundColor: COLORS.aiLight, borderRadius: RADIUS.md, paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, marginBottom: SPACING.md, borderWidth: 1, borderColor: COLORS.aiMid },
  levelText:   { fontSize: TYPOGRAPHY.sm, color: COLORS.aiDark, fontWeight: TYPOGRAPHY.medium },

  navigateBtn:     { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, justifyContent: 'center', backgroundColor: COLORS.primaryLight, borderRadius: RADIUS.lg, padding: SPACING.md, marginTop: SPACING.sm, marginBottom: SPACING.md, borderWidth: 1, borderColor: COLORS.primaryMid },
  navigateBtnText: { fontSize: TYPOGRAPHY.sm, color: COLORS.primaryDark, fontWeight: TYPOGRAPHY.semibold },

  firstAidPreview:     { borderRadius: RADIUS.lg, padding: SPACING.md, marginBottom: SPACING.md, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border, borderLeftWidth: 4, ...SHADOWS.sm },
  firstAidPreviewRow:  { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginBottom: 5 },
  firstAidPreviewTitle:{ fontSize: TYPOGRAPHY.sm, fontWeight: TYPOGRAPHY.bold },
  firstAidPreviewStep: { fontSize: TYPOGRAPHY.sm, color: COLORS.textSecondary, lineHeight: 20 },

  contextCard: { flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.sm, backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, padding: SPACING.md, marginBottom: SPACING.lg, borderWidth: 1, borderColor: COLORS.border },
  contextText: { fontSize: TYPOGRAPHY.sm, color: COLORS.textSecondary, flex: 1, lineHeight: 20 },

  acceptBtn:     { backgroundColor: COLORS.primary, borderRadius: RADIUS.xl, padding: SPACING.lg, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACING.md, marginBottom: SPACING.md, ...SHADOWS.md },
  acceptBtnText: { fontSize: TYPOGRAPHY.lg, fontWeight: TYPOGRAPHY.bold, color: COLORS.white },
  declineBtn:    { backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: SPACING.lg, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border },
  declineBtnText:{ fontSize: TYPOGRAPHY.base, color: COLORS.textSecondary, fontWeight: TYPOGRAPHY.medium },

  respondingBanner: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, backgroundColor: COLORS.primaryLight, borderRadius: RADIUS.xl, padding: SPACING.md, justifyContent: 'center', marginBottom: SPACING.md, borderWidth: 1, borderColor: COLORS.primaryMid },
  respondingText:   { fontSize: TYPOGRAPHY.base, fontWeight: TYPOGRAPHY.semibold, color: COLORS.primaryDark },

  navigateCTA:      { backgroundColor: COLORS.info, borderRadius: RADIUS.xl, padding: SPACING.lg, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: SPACING.lg, ...SHADOWS.md },
  navigateCTALeft:  { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  navigateCTAIcon:  { width: 40, height: 40, borderRadius: RADIUS.md, backgroundColor: 'rgba(255,255,255,0.20)', justifyContent: 'center', alignItems: 'center' },
  navigateCTATitle: { fontSize: TYPOGRAPHY.base, fontWeight: TYPOGRAPHY.bold, color: COLORS.white },
  navigateCTASub:   { fontSize: TYPOGRAPHY.sm, color: 'rgba(255,255,255,0.75)', marginTop: 2 },

  sectionLabel: { fontSize: TYPOGRAPHY.xs, fontWeight: TYPOGRAPHY.semibold, color: COLORS.textSecondary, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: SPACING.md },

  guideHeader:   { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, marginBottom: SPACING.md },
  guideIconWrap: { width: 44, height: 44, borderRadius: RADIUS.md, justifyContent: 'center', alignItems: 'center' },
  guideTitle:    { fontSize: TYPOGRAPHY.base, fontWeight: TYPOGRAPHY.semibold, color: COLORS.text },
  guideProgress: { fontSize: TYPOGRAPHY.xs, color: COLORS.textSecondary, marginTop: 2 },

  progressBg:   { height: 4, backgroundColor: COLORS.surfaceAlt, borderRadius: RADIUS.full, marginBottom: SPACING.md, overflow: 'hidden' },
  progressFill: { height: 4, borderRadius: RADIUS.full },

  stepCard:  { borderRadius: RADIUS.lg, padding: SPACING.lg, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border, borderLeftWidth: 4, marginBottom: SPACING.lg, gap: SPACING.md, ...SHADOWS.sm },
  stepNum:   { fontSize: TYPOGRAPHY.xs, fontWeight: TYPOGRAPHY.bold, color: COLORS.textSecondary, textTransform: 'uppercase', letterSpacing: 0.6 },
  stepText:  { fontSize: TYPOGRAPHY.md, color: COLORS.text, lineHeight: 24 },
  nextBtn:   { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACING.sm, borderRadius: RADIUS.lg, padding: SPACING.md },
  nextBtnText:{ fontSize: TYPOGRAPHY.base, fontWeight: TYPOGRAPHY.bold, color: COLORS.white },

  allStepRow:     { flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.md, marginBottom: SPACING.md },
  allStepNum:     { width: 24, height: 24, borderRadius: RADIUS.full, justifyContent: 'center', alignItems: 'center', flexShrink: 0, marginTop: 1 },
  allStepNumText: { fontSize: TYPOGRAPHY.xs, fontWeight: TYPOGRAPHY.bold },
  allStepText:    { flex: 1, fontSize: TYPOGRAPHY.sm, color: COLORS.textSecondary, lineHeight: 20 },

  mapContainer: {
    height: 160,
    borderRadius: RADIUS.xl,
    overflow: 'hidden',
    marginBottom: SPACING.md,
    ...SHADOWS.md,
  },
  miniMap: {
    flex: 1,
  },
  crashPin: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 3,
    ...SHADOWS.sm,
  },

});