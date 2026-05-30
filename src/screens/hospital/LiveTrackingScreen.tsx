// src/screens/hospital/LiveTrackingScreen.tsx
import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView, Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import MapView, { Marker, Polyline, Circle } from 'react-native-maps';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS, SHADOWS } from '../../theme';
import { MOCK_CASES, HOSPITAL_INFO, HospitalCase } from '../../data/hospitalMockData';

const HOSPITAL_LOC = { latitude: 13.0827, longitude: 80.2707 };

export default function LiveTrackingScreen() {
  const [cases,       setCases]     = useState(MOCK_CASES);
  const [activeCase,  setActiveCase] = useState(MOCK_CASES[0]);
  const [ambLoc,      setAmbLoc]    = useState(MOCK_CASES[0].ambulanceLoc);
  const [etaSecs,     setEtaSecs]   = useState(MOCK_CASES[0].etaMinutes * 60);
  const [corridorOn,  setCorridorOn] = useState(true);

  const mapRef    = useRef<MapView>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // ETA countdown
  useEffect(() => {
    const t = setInterval(() => setEtaSecs((p) => Math.max(0, p - 1)), 1000);
    return () => clearInterval(t);
  }, []);

  // Animate ambulance moving toward hospital
  useEffect(() => {
    const t = setInterval(() => {
      setAmbLoc((prev) => {
        const dlat = (HOSPITAL_LOC.latitude  - prev.latitude)  * 0.06;
        const dlng = (HOSPITAL_LOC.longitude - prev.longitude) * 0.06;
        return { latitude: prev.latitude + dlat, longitude: prev.longitude + dlng };
      });
    }, 2500);
    return () => clearInterval(t);
  }, []);

  // Pulse animation
  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.2, duration: 700, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1.0, duration: 700, useNativeDriver: true }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, []);

  // Fit map on case change
  useEffect(() => {
    setTimeout(() => {
      mapRef.current?.fitToCoordinates(
        [ambLoc, activeCase.crashLoc, HOSPITAL_LOC],
        { edgePadding: { top: 60, right: 50, bottom: 80, left: 50 }, animated: true },
      );
    }, 600);
  }, [activeCase]);

  const formatEta = (secs: number) => {
    if (secs <= 0) return 'Arriving now';
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}m ${s < 10 ? '0' : ''}${s}s`;
  };

  const switchCase = (c: HospitalCase) => {
    setActiveCase(c);
    setAmbLoc(c.ambulanceLoc);
    setEtaSecs(c.etaMinutes * 60);
  };

  const sevColor = (s: number) =>
    s >= 4.5 ? '#B91C1C' : s >= 3.5 ? COLORS.emergency : s >= 2.5 ? COLORS.warning : COLORS.primary;

  return (
    <SafeAreaView style={styles.safe} edges={[]}>

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Live Tracking</Text>
          <Text style={styles.headerSub}>{HOSPITAL_INFO.name}</Text>
        </View>
        <View style={styles.liveBadge}>
          <Animated.View style={[styles.liveDot, { transform: [{ scale: pulseAnim }] }]} />
          <Text style={styles.liveText}>Live</Text>
        </View>
      </View>

      {/* Case selector tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.caseTabScroll}
        contentContainerStyle={styles.caseTabContent}
      >
        {cases.map((c) => (
          <TouchableOpacity
            key={c.id}
            style={[styles.caseTab, activeCase.id === c.id && styles.caseTabActive, { borderColor: sevColor(c.severity) + '60' }]}
            onPress={() => switchCase(c)}
          >
            <View style={[styles.caseTabDot, { backgroundColor: sevColor(c.severity) }]} />
            <Text style={[styles.caseTabText, activeCase.id === c.id && { color: COLORS.text, fontWeight: TYPOGRAPHY.bold }]}>
              {c.patientId}
            </Text>
            <Text style={[styles.caseTabSev, { color: sevColor(c.severity) }]}>
              {c.severity.toFixed(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* ETA hero */}
      <View style={styles.etaHero}>
        <View>
          <Text style={styles.etaNum}>{formatEta(etaSecs)}</Text>
          <Text style={styles.etaLabel}>{activeCase.ambulanceName} · ETA to hospital</Text>
        </View>
        <View style={styles.etaBadges}>
          {corridorOn && (
            <View style={styles.corridorBadge}>
              <Ionicons name="car" size={12} color={COLORS.primaryDark} />
              <Text style={styles.corridorText}>Green corridor active</Text>
            </View>
          )}
          <View style={[styles.statusBadge, {
            backgroundColor: activeCase.ambulanceStatus === 'arriving' ? COLORS.emergencyLight : COLORS.infoLight,
          }]}>
            <Text style={[styles.statusBadgeText, {
              color: activeCase.ambulanceStatus === 'arriving' ? COLORS.emergencyDark : COLORS.infoDark,
            }]}>
              {activeCase.ambulanceStatus === 'arriving' ? 'Arriving' :
               activeCase.ambulanceStatus === 'enroute'  ? 'En route' : 'Dispatched'}
            </Text>
          </View>
        </View>
      </View>

      {/* Map */}
      <View style={styles.mapWrap}>
        <MapView
          ref={mapRef}
          style={styles.map}
          initialRegion={{
            latitude:       HOSPITAL_LOC.latitude,
            longitude:      HOSPITAL_LOC.longitude,
            latitudeDelta:  0.08,
            longitudeDelta: 0.08,
          }}
        >
          {/* Crash site */}
          <Marker coordinate={activeCase.crashLoc} anchor={{ x: 0.5, y: 0.5 }}
            title="Crash site" description={activeCase.location}>
            <View style={styles.crashMarker}>
              <Ionicons name="alert-circle" size={24} color={COLORS.emergency} />
            </View>
          </Marker>
          <Circle center={activeCase.crashLoc} radius={200}
            fillColor={COLORS.emergency + '18'} strokeColor={COLORS.emergency + '50'} strokeWidth={1.5} />

          {/* Ambulance */}
          <Marker coordinate={ambLoc} anchor={{ x: 0.5, y: 0.5 }} title={activeCase.ambulanceName}>
            <View style={styles.ambMarker}>
              <Ionicons name="car-sport" size={16} color={COLORS.white} />
            </View>
          </Marker>

          {/* Route: crash → ambulance */}
          <Polyline coordinates={[activeCase.crashLoc, ambLoc]}
            strokeColor={COLORS.warning} strokeWidth={2} lineDashPattern={[6, 3]} />

          {/* Route: ambulance → hospital */}
          <Polyline coordinates={[ambLoc, HOSPITAL_LOC]}
            strokeColor={COLORS.info} strokeWidth={3} lineDashPattern={[8, 4]} />

          {/* Hospital */}
          <Marker coordinate={HOSPITAL_LOC} anchor={{ x: 0.5, y: 0.5 }} title={HOSPITAL_INFO.name}>
            <View style={styles.hospitalMarker}>
              <Ionicons name="business" size={16} color={COLORS.white} />
            </View>
          </Marker>
          <Circle center={HOSPITAL_LOC} radius={150}
            fillColor={COLORS.primary + '18'} strokeColor={COLORS.primary + '60'} strokeWidth={1.5} />
        </MapView>

        {/* Legend */}
        <View style={styles.legend}>
          <LegendItem color={COLORS.emergency} icon="alert-circle"  label="Crash"     />
          <LegendItem color={COLORS.info}      icon="car-sport"     label="Ambulance" />
          <LegendItem color={COLORS.primary}   icon="business"      label="Hospital"  />
        </View>
      </View>

      {/* Patient info strip */}
      <View style={styles.patientStrip}>
        <PatientStat icon="heart"    color={activeCase.hr   > 120 ? COLORS.emergency : COLORS.text} label="HR"   value={`${activeCase.hr} bpm`} />
        <PatientStat icon="water"    color={activeCase.spo2 < 95  ? COLORS.emergency : COLORS.text} label="SpO2" value={`${activeCase.spo2}%`}  />
        <PatientStat icon="medical"  color={COLORS.info}                                             label="Blood" value={activeCase.bloodGroup}  />
        <PatientStat icon="fitness"  color={sevColor(activeCase.severity)}                           label="Sev." value={activeCase.severity.toFixed(1)} />
      </View>

    </SafeAreaView>
  );
}

function LegendItem({ color, icon, label }: any) {
  return (
    <View style={styles.legendItem}>
      <Ionicons name={icon} size={11} color={color} />
      <Text style={styles.legendText}>{label}</Text>
    </View>
  );
}

function PatientStat({ icon, color, label, value }: any) {
  return (
    <View style={styles.pStat}>
      <Ionicons name={icon} size={15} color={color} />
      <Text style={[styles.pStatVal, { color }]}>{value}</Text>
      <Text style={styles.pStatLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe:   { flex: 1, backgroundColor: COLORS.background },

  header:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: SPACING.base, paddingVertical: SPACING.md, borderBottomWidth: 1, borderBottomColor: COLORS.border, backgroundColor: COLORS.white },
  headerTitle: { fontSize: TYPOGRAPHY.lg, fontWeight: TYPOGRAPHY.bold, color: COLORS.text },
  headerSub:   { fontSize: TYPOGRAPHY.xs, color: COLORS.textSecondary, marginTop: 2 },
  liveBadge:   { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: COLORS.emergencyLight, paddingHorizontal: SPACING.md, paddingVertical: 6, borderRadius: RADIUS.full },
  liveDot:     { width: 7, height: 7, borderRadius: 4, backgroundColor: COLORS.emergency },
  liveText:    { fontSize: TYPOGRAPHY.xs, fontWeight: TYPOGRAPHY.bold, color: COLORS.emergencyDark },

  caseTabScroll:   { flexGrow: 0, borderBottomWidth: 1, borderBottomColor: COLORS.border, backgroundColor: COLORS.white },
  caseTabContent:  { paddingHorizontal: SPACING.base, paddingVertical: SPACING.sm, gap: SPACING.sm, flexDirection: 'row' },
  caseTab:         { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: SPACING.md, paddingVertical: 7, borderRadius: RADIUS.full, backgroundColor: COLORS.surface, borderWidth: 1 },
  caseTabActive:   { backgroundColor: COLORS.white, ...SHADOWS.sm },
  caseTabDot:      { width: 7, height: 7, borderRadius: 4 },
  caseTabText:     { fontSize: TYPOGRAPHY.sm, color: COLORS.textSecondary },
  caseTabSev:      { fontSize: TYPOGRAPHY.xs, fontWeight: TYPOGRAPHY.bold },

  etaHero:       { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: SPACING.base, paddingVertical: SPACING.md, backgroundColor: COLORS.primaryLight, borderBottomWidth: 1, borderBottomColor: COLORS.primaryMid },
  etaNum:        { fontSize: TYPOGRAPHY.xxl, fontWeight: TYPOGRAPHY.bold, color: COLORS.primaryDark, letterSpacing: -0.5 },
  etaLabel:      { fontSize: TYPOGRAPHY.xs, color: COLORS.primaryDeep, marginTop: 2 },
  etaBadges:     { alignItems: 'flex-end', gap: 5 },
  corridorBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: COLORS.white, paddingHorizontal: SPACING.md, paddingVertical: 4, borderRadius: RADIUS.full, borderWidth: 1, borderColor: COLORS.primaryMid },
  corridorText:  { fontSize: TYPOGRAPHY.xs, color: COLORS.primaryDark, fontWeight: TYPOGRAPHY.medium },
  statusBadge:    { paddingHorizontal: SPACING.md, paddingVertical: 4, borderRadius: RADIUS.full },
  statusBadgeText:{ fontSize: TYPOGRAPHY.xs, fontWeight: TYPOGRAPHY.semibold },

  mapWrap:        { flex: 1, position: 'relative' },
  map:            { flex: 1 },
  crashMarker:    { backgroundColor: COLORS.white, borderRadius: 20, padding: 3, ...SHADOWS.md },
  ambMarker:      { backgroundColor: COLORS.info, borderRadius: 8, padding: 7, ...SHADOWS.md },
  hospitalMarker: { backgroundColor: COLORS.primary, borderRadius: 8, padding: 7, ...SHADOWS.md },
  legend:         { position: 'absolute', bottom: SPACING.sm, left: SPACING.sm, flexDirection: 'row', gap: 8, backgroundColor: 'rgba(255,255,255,0.92)', borderRadius: RADIUS.md, paddingHorizontal: SPACING.sm, paddingVertical: 5, ...SHADOWS.sm },
  legendItem:     { flexDirection: 'row', alignItems: 'center', gap: 4 },
  legendText:     { fontSize: 9, color: COLORS.textSecondary },

  patientStrip: { flexDirection: 'row', backgroundColor: COLORS.white, borderTopWidth: 1, borderTopColor: COLORS.border, paddingVertical: SPACING.md },
  pStat:        { flex: 1, alignItems: 'center', gap: 3, borderRightWidth: 1, borderRightColor: COLORS.border },
  pStatVal:     { fontSize: TYPOGRAPHY.lg, fontWeight: TYPOGRAPHY.bold },
  pStatLabel:   { fontSize: TYPOGRAPHY.xs, color: COLORS.textSecondary },
});
