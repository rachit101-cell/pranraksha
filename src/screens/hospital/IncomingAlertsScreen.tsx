// src/screens/hospital/IncomingAlertsScreen.tsx
import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS, SHADOWS } from '../../theme';
import { MOCK_CASES, HOSPITAL_INFO, HospitalCase } from '../../data/hospitalMockData';

export default function IncomingAlertsScreen() {
  const [cases,       setCases]       = useState<HospitalCase[]>(MOCK_CASES);
  const [selectedId,  setSelectedId]  = useState<string | null>('CASE-001');
  const [etaCounters, setEtaCounters] = useState<Record<string, number>>({
    'CASE-001': 4 * 60,
    'CASE-002': 8 * 60,
    'CASE-003': 2 * 60,
  });

  const pulseAnim = useRef(new Animated.Value(1)).current;

  // ETA countdown
  useEffect(() => {
    const t = setInterval(() => {
      setEtaCounters((prev) => {
        const next = { ...prev };
        Object.keys(next).forEach((k) => {
          if (next[k] > 0) next[k]--;
        });
        return next;
      });
    }, 1000);
    return () => clearInterval(t);
  }, []);

  // Pulse for critical cases
  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.04, duration: 600, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1.00, duration: 600, useNativeDriver: true }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, []);

  const formatEta = (secs: number) => {
    if (secs <= 0) return 'Arriving';
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return m > 0 ? `${m}m ${s < 10 ? '0' : ''}${s}s` : `${s}s`;
  };

  const severityColor = (s: number) =>
    s >= 4.5 ? '#B91C1C' : s >= 3.5 ? COLORS.emergency : s >= 2.5 ? COLORS.warning : COLORS.primary;

  const severityLabel = (s: number) =>
    s >= 4.5 ? 'Critical' : s >= 3.5 ? 'Severe' : s >= 2.5 ? 'Moderate' : 'Minor';

  const statusConfig = {
    dispatched: { label: 'Dispatched', color: COLORS.info },
    enroute:    { label: 'En route',   color: COLORS.warning },
    arriving:   { label: 'Arriving',   color: COLORS.emergency },
    arrived:    { label: 'Arrived',    color: COLORS.primary },
  };

  const selectedCase = cases.find((c) => c.id === selectedId);

  return (
    <SafeAreaView style={styles.safe} edges={[]}>

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Incoming Alerts</Text>
          <Text style={styles.headerSub}>{HOSPITAL_INFO.name} · {HOSPITAL_INFO.type}</Text>
        </View>
        <View style={styles.liveBadge}>
          <Animated.View style={[styles.liveDot, { transform: [{ scale: pulseAnim }] }]} />
          <Text style={styles.liveText}>{cases.length} active</Text>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

        {/* Case cards */}
        {cases.map((c) => {
          const sc     = severityColor(c.severity);
          const isSel  = selectedId === c.id;
          const isCrit = c.severity >= 4.0;
          const stCfg  = statusConfig[c.ambulanceStatus];

          return (
            <Animated.View
              key={c.id}
              style={[
                isCrit && { transform: [{ scale: pulseAnim }] },
              ]}
            >
              <TouchableOpacity
                style={[styles.caseCard, isSel && styles.caseCardSelected, { borderLeftColor: sc }]}
                onPress={() => setSelectedId(isSel ? null : c.id)}
                activeOpacity={0.88}
              >
                {/* Top row */}
                <View style={styles.caseTop}>
                  <View style={[styles.sevBadge, { backgroundColor: sc + '18' }]}>
                    <Text style={[styles.sevNum, { color: sc }]}>{c.severity.toFixed(1)}</Text>
                    <Text style={[styles.sevLabel, { color: sc }]}>{severityLabel(c.severity)}</Text>
                  </View>
                  <View style={styles.caseMeta}>
                    <Text style={styles.patientId}>{c.patientId}</Text>
                    <Text style={styles.caseLocation} numberOfLines={1}>{c.location}</Text>
                  </View>
                  <View style={styles.caseRight}>
                    <View style={[styles.etaBadge, { backgroundColor: stCfg.color + '18' }]}>
                      <Text style={[styles.etaNum, { color: stCfg.color }]}>
                        {formatEta(etaCounters[c.id] ?? 0)}
                      </Text>
                    </View>
                    <View style={[styles.statusPill, { backgroundColor: stCfg.color + '15' }]}>
                      <Text style={[styles.statusText, { color: stCfg.color }]}>{stCfg.label}</Text>
                    </View>
                  </View>
                </View>

                {/* Vitals row */}
                <View style={styles.vitalsRow}>
                  <VitalChip icon="heart"    value={`${c.hr}`}      unit="bpm"  color={c.hr > 120 ? COLORS.emergency : COLORS.text} />
                  <VitalChip icon="water"    value={`${c.spo2}`}    unit="SpO2" color={c.spo2 < 95 ? COLORS.emergency : COLORS.text} />
                  <VitalChip icon="medical"  value={c.bloodGroup}   unit="Blood" color={COLORS.info} />
                  <VitalChip icon="car-sport" value={`${c.deltaV}`} unit="km/h" color={COLORS.textSecondary} />
                </View>

                {/* Injuries */}
                <View style={styles.injuryRow}>
                  {c.injuries.map((inj, i) => (
                    <View key={i} style={styles.injuryPill}>
                      <Text style={styles.injuryText}>{inj}</Text>
                    </View>
                  ))}
                </View>

                {/* Expanded detail */}
                {isSel && (
                  <View style={styles.expandedDetail}>
                    <View style={styles.expandDivider} />

                    {/* Ambulance */}
                    <DetailRow icon="car-sport" iconColor={COLORS.info}
                      label="Ambulance"   value={c.ambulanceName} />
                    <DetailRow icon="alert-circle" iconColor={COLORS.emergency}
                      label="Airbag"      value={c.airbagDeployed ? 'Deployed' : 'Not triggered'} />
                    <DetailRow icon="speedometer" iconColor={COLORS.warning}
                      label="Impact ΔV"   value={`${c.deltaV} km/h`} />
                    <DetailRow icon="time" iconColor={COLORS.textSecondary}
                      label="Detected"    value={getTimeAgo(c.detectedAt)} />

                    {/* Prep status */}
                    <View style={styles.prepSummary}>
                      <Text style={styles.prepSummaryTitle}>Trauma prep status</Text>
                      <View style={styles.prepPills}>
                        <PrepPill label="Bay ready"  done={c.prep.traumaBayReady} />
                        <PrepPill label="ICU"        done={c.prep.icuReserved} />
                        <PrepPill label="Blood"      done={c.prep.bloodArranged} />
                        <PrepPill label="Team"       done={c.prep.emergencyTeamAlerted} />
                        <PrepPill label="Surgeon"    done={c.prep.surgeonAssigned} />
                      </View>
                    </View>

                    {/* MIST if available */}
                    {c.mist && (
                      <View style={styles.mistPreview}>
                        <View style={styles.mistPreviewTitleRow}>
                          <Ionicons name="document-text" size={13} color={COLORS.primaryDark} />
                          <Text style={styles.mistPreviewTitle}>MIST Summary</Text>
                        </View>
                        <Text style={styles.mistPreviewText} numberOfLines={2}>
                          {c.mist.mechanism}
                        </Text>
                      </View>
                    )}
                  </View>
                )}

                <Ionicons
                  name={isSel ? 'chevron-up' : 'chevron-down'}
                  size={14}
                  color={COLORS.textTertiary}
                  style={{ alignSelf: 'center', marginTop: SPACING.sm }}
                />
              </TouchableOpacity>
            </Animated.View>
          );
        })}

        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Sub-components ───────────────────────────────────────────
function VitalChip({ icon, value, unit, color }: any) {
  return (
    <View style={styles.vChip}>
      <Ionicons name={icon} size={12} color={color} />
      <Text style={[styles.vChipVal, { color }]}>{value}</Text>
      <Text style={styles.vChipUnit}>{unit}</Text>
    </View>
  );
}

function DetailRow({ icon, iconColor, label, value }: any) {
  return (
    <View style={styles.detailRow}>
      <Ionicons name={icon} size={14} color={iconColor} />
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

function PrepPill({ label, done }: { label: string; done: boolean }) {
  return (
    <View style={[styles.prepPill, { backgroundColor: done ? COLORS.primaryLight : COLORS.surfaceAlt }]}>
      <Ionicons
        name={done ? 'checkmark-circle' : 'ellipse-outline'}
        size={11}
        color={done ? COLORS.primaryDark : COLORS.textTertiary}
      />
      <Text style={[styles.prepPillText, { color: done ? COLORS.primaryDark : COLORS.textTertiary }]}>
        {label}
      </Text>
    </View>
  );
}

function getTimeAgo(ts: number): string {
  const diff = Math.floor((Date.now() - ts) / 1000);
  if (diff < 60)  return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  return `${Math.floor(diff / 3600)}h ago`;
}

// ─── Styles ───────────────────────────────────────────────────
const styles = StyleSheet.create({
  safe:   { flex: 1, backgroundColor: COLORS.background },
  scroll: { paddingHorizontal: SPACING.base, paddingTop: SPACING.md },

  header:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: SPACING.base, paddingVertical: SPACING.md, borderBottomWidth: 1, borderBottomColor: COLORS.border, backgroundColor: COLORS.white },
  headerTitle: { fontSize: TYPOGRAPHY.lg, fontWeight: TYPOGRAPHY.bold, color: COLORS.text },
  headerSub:   { fontSize: TYPOGRAPHY.xs, color: COLORS.textSecondary, marginTop: 2 },
  liveBadge:   { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: COLORS.emergencyLight, paddingHorizontal: SPACING.md, paddingVertical: 6, borderRadius: RADIUS.full },
  liveDot:     { width: 7, height: 7, borderRadius: 4, backgroundColor: COLORS.emergency },
  liveText:    { fontSize: TYPOGRAPHY.xs, fontWeight: TYPOGRAPHY.bold, color: COLORS.emergencyDark },

  caseCard:         { backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: SPACING.md, marginBottom: SPACING.md, borderWidth: 1, borderColor: COLORS.border, borderLeftWidth: 4, ...SHADOWS.md },
  caseCardSelected: { borderColor: COLORS.primary, borderTopWidth: 1, borderRightWidth: 1, borderBottomWidth: 1 },

  caseTop:    { flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.md, marginBottom: SPACING.sm },
  sevBadge:   { alignItems: 'center', paddingHorizontal: SPACING.sm, paddingVertical: 6, borderRadius: RADIUS.md, minWidth: 52 },
  sevNum:     { fontSize: TYPOGRAPHY.xl, fontWeight: TYPOGRAPHY.bold, lineHeight: 24 },
  sevLabel:   { fontSize: 10, fontWeight: TYPOGRAPHY.semibold },
  caseMeta:   { flex: 1 },
  patientId:  { fontSize: TYPOGRAPHY.base, fontWeight: TYPOGRAPHY.bold, color: COLORS.text },
  caseLocation:{ fontSize: TYPOGRAPHY.sm, color: COLORS.textSecondary, marginTop: 2 },
  caseRight:  { alignItems: 'flex-end', gap: 4 },
  etaBadge:   { paddingHorizontal: SPACING.sm, paddingVertical: 4, borderRadius: RADIUS.md },
  etaNum:     { fontSize: TYPOGRAPHY.md, fontWeight: TYPOGRAPHY.bold },
  statusPill: { paddingHorizontal: SPACING.sm, paddingVertical: 2, borderRadius: RADIUS.full },
  statusText: { fontSize: TYPOGRAPHY.xs, fontWeight: TYPOGRAPHY.semibold },

  vitalsRow:  { flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.sm },
  vChip:      { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: COLORS.surface, paddingHorizontal: SPACING.sm, paddingVertical: 4, borderRadius: RADIUS.md },
  vChipVal:   { fontSize: TYPOGRAPHY.sm, fontWeight: TYPOGRAPHY.bold },
  vChipUnit:  { fontSize: 10, color: COLORS.textSecondary },

  injuryRow:   { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  injuryPill:  { backgroundColor: COLORS.emergencyLight, paddingHorizontal: 8, paddingVertical: 3, borderRadius: RADIUS.full },
  injuryText:  { fontSize: 10, color: COLORS.emergencyDark, fontWeight: TYPOGRAPHY.medium },

  expandedDetail:  { marginTop: SPACING.md },
  expandDivider:   { height: 1, backgroundColor: COLORS.border, marginBottom: SPACING.md },
  detailRow:       { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, paddingVertical: 5, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  detailLabel:     { fontSize: TYPOGRAPHY.sm, color: COLORS.textSecondary, flex: 1 },
  detailValue:     { fontSize: TYPOGRAPHY.sm, fontWeight: TYPOGRAPHY.medium, color: COLORS.text },

  prepSummary:      { marginTop: SPACING.md },
  prepSummaryTitle: { fontSize: TYPOGRAPHY.xs, fontWeight: TYPOGRAPHY.semibold, color: COLORS.textSecondary, textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: 8 },
  prepPills:        { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  prepPill:         { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: RADIUS.full },
  prepPillText:     { fontSize: 11, fontWeight: TYPOGRAPHY.medium },

  mistPreview:     { marginTop: SPACING.md, backgroundColor: COLORS.primaryLight, borderRadius: RADIUS.md, padding: SPACING.md },
  mistPreviewTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 4 },
  mistPreviewTitle:{ fontSize: TYPOGRAPHY.sm, fontWeight: TYPOGRAPHY.bold, color: COLORS.primaryDark, marginBottom: 4 },
  mistPreviewText: { fontSize: TYPOGRAPHY.sm, color: COLORS.primaryDeep, lineHeight: 18 },
});
