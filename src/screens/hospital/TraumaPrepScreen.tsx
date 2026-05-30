// src/screens/hospital/TraumaPrepScreen.tsx
import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS, SHADOWS } from '../../theme';
import { MOCK_CASES, HospitalCase } from '../../data/hospitalMockData';

type PrepKey = keyof HospitalCase['prep'];

const PREP_STEPS: { key: PrepKey; label: string; desc: string; icon: string; urgency: 'high' | 'medium' | 'low' }[] = [
  { key: 'traumaBayReady',       label: 'Trauma bay ready',       desc: 'Bay cleaned, equipment checked and in place',       icon: 'bed',                urgency: 'high'   },
  { key: 'icuReserved',          label: 'ICU bed reserved',       desc: 'ICU bed allocated and monitoring equipment ready',  icon: 'heart-circle',       urgency: 'high'   },
  { key: 'bloodArranged',        label: 'Blood units arranged',   desc: 'Matching blood type sourced and cross-checked',     icon: 'water',              urgency: 'high'   },
  { key: 'emergencyTeamAlerted', label: 'Emergency team alerted', desc: 'Trauma team, anaesthesia, nursing staff notified',  icon: 'people',             urgency: 'medium' },
  { key: 'surgeonAssigned',      label: 'Surgeon assigned',       desc: 'On-call surgeon confirmed and briefed on MIST',     icon: 'medical',            urgency: 'medium' },
];

export default function TraumaPrepScreen() {
  const [preps, setPreps] = useState<Record<string, HospitalCase['prep']>>(() => {
    const map: Record<string, HospitalCase['prep']> = {};
    MOCK_CASES.forEach((c) => { map[c.id] = { ...c.prep }; });
    return map;
  });
  const [activeCase, setActiveCase] = useState(MOCK_CASES[0]);

  const toggleStep = (caseId: string, key: PrepKey) => {
    setPreps((prev) => ({
      ...prev,
      [caseId]: { ...prev[caseId], [key]: !prev[caseId][key] },
    }));
  };

  const completionCount = (caseId: string) =>
    Object.values(preps[caseId] ?? {}).filter(Boolean).length;

  const totalSteps = PREP_STEPS.length;

  const urgencyColor = { high: COLORS.emergency, medium: COLORS.warning, low: COLORS.primary };

  const sevColor = (s: number) =>
    s >= 4.5 ? '#B91C1C' : s >= 3.5 ? COLORS.emergency : s >= 2.5 ? COLORS.warning : COLORS.primary;

  return (
    <SafeAreaView style={styles.safe} edges={[]}>

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Trauma Preparation</Text>
          <Text style={styles.headerSub}>Update readiness for incoming patients</Text>
        </View>
        <View style={[styles.readyBadge, {
          backgroundColor: completionCount(activeCase.id) === totalSteps
            ? COLORS.primaryLight : COLORS.warningLight,
        }]}>
          <Text style={[styles.readyText, {
            color: completionCount(activeCase.id) === totalSteps
              ? COLORS.primaryDark : COLORS.warningDark,
          }]}>
            {completionCount(activeCase.id)}/{totalSteps} ready
          </Text>
        </View>
      </View>

      {/* Case selector */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.caseSelectorScroll}
        contentContainerStyle={styles.caseSelectorContent}
      >
        {MOCK_CASES.map((c) => {
          const done  = completionCount(c.id);
          const isAct = activeCase.id === c.id;
          return (
            <TouchableOpacity
              key={c.id}
              style={[styles.caseSelector, isAct && styles.caseSelectorActive]}
              onPress={() => setActiveCase(c)}
            >
              <View style={styles.caseSelTop}>
                <View style={[styles.caseSelDot, { backgroundColor: sevColor(c.severity) }]} />
                <Text style={[styles.caseSelId, isAct && styles.caseSelIdActive]}
                  numberOfLines={1}
                >
                  {c.patientId}
                </Text>
              </View>
              <View style={[styles.caseSelBadge, {
                backgroundColor: done === totalSteps
                  ? COLORS.primaryLight : COLORS.emergencyLight,
              }]}>
                <Text style={[styles.caseSelBadgeText, {
                  color: done === totalSteps
                    ? COLORS.primaryDark : COLORS.emergencyDark,
                }]}>
                  {done}/{totalSteps}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* Patient summary */}
        <View style={[styles.patientCard, { borderLeftColor: sevColor(activeCase.severity) }]}>
          <View style={styles.patientCardRow}>
            <View>
              <Text style={styles.patientId}>{activeCase.patientId}</Text>
              <Text style={styles.patientLocation}>{activeCase.location}</Text>
            </View>
            <View style={styles.patientStats}>
              <Text style={[styles.patientSev, { color: sevColor(activeCase.severity) }]}>
                {activeCase.severity.toFixed(1)}/5
              </Text>
              <Text style={styles.patientBlood}>{activeCase.bloodGroup}</Text>
            </View>
          </View>
          <View style={styles.patientInjuries}>
            {activeCase.injuries.map((inj, i) => (
              <View key={i} style={styles.injuryPill}>
                <Text style={styles.injuryText}>{inj}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Progress bar */}
        <View style={styles.progressSection}>
          <View style={styles.progressLabelRow}>
            <Text style={styles.progressLabel}>Overall readiness</Text>
            <Text style={styles.progressPct}>
              {Math.round((completionCount(activeCase.id) / totalSteps) * 100)}%
            </Text>
          </View>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, {
              width: `${(completionCount(activeCase.id) / totalSteps) * 100}%`,
              backgroundColor: completionCount(activeCase.id) === totalSteps
                ? COLORS.primary : COLORS.warning,
            }]} />
          </View>
        </View>

        {/* Prep checklist */}
        <Text style={styles.sectionLabel}>Preparation checklist</Text>
        {PREP_STEPS.map((step) => {
          const isDone = preps[activeCase.id]?.[step.key] ?? false;
          const uc     = urgencyColor[step.urgency];
          return (
            <TouchableOpacity
              key={step.key}
              style={[styles.prepCard, isDone && styles.prepCardDone]}
              onPress={() => toggleStep(activeCase.id, step.key)}
              activeOpacity={0.85}
            >
              <View style={[styles.prepIconWrap, {
                backgroundColor: isDone ? COLORS.primaryLight : uc + '15',
              }]}>
                <Ionicons
                  name={step.icon as any}
                  size={20}
                  color={isDone ? COLORS.primary : uc}
                />
              </View>
              <View style={styles.prepInfo}>
                <Text style={[styles.prepLabel, isDone && styles.prepLabelDone]}>
                  {step.label}
                </Text>
                <Text style={styles.prepDesc}>{step.desc}</Text>
                <View style={[styles.urgencyPill, { backgroundColor: uc + '15' }]}>
                  <Text style={[styles.urgencyText, { color: uc }]}>
                    {step.urgency.charAt(0).toUpperCase() + step.urgency.slice(1)} priority
                  </Text>
                </View>
              </View>
              <View style={[styles.checkCircle, isDone && styles.checkCircleDone]}>
                {isDone && <Ionicons name="checkmark" size={16} color={COLORS.white} />}
              </View>
            </TouchableOpacity>
          );
        })}

        {/* All done banner */}
        {completionCount(activeCase.id) === totalSteps && (
          <View style={styles.allDoneBanner}>
            <Ionicons name="checkmark-circle" size={22} color={COLORS.primaryDark} />
            <View>
              <Text style={styles.allDoneTitle}>Trauma bay fully prepared</Text>
              <Text style={styles.allDoneSub}>
                Ready to receive {activeCase.patientId}
              </Text>
            </View>
          </View>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe:   { flex: 1, backgroundColor: COLORS.background },
  scroll: { paddingHorizontal: SPACING.base, paddingTop: SPACING.md },

  header:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: SPACING.base, paddingVertical: SPACING.md, borderBottomWidth: 1, borderBottomColor: COLORS.border, backgroundColor: COLORS.white },
  headerTitle: { fontSize: TYPOGRAPHY.lg, fontWeight: TYPOGRAPHY.bold, color: COLORS.text },
  headerSub:   { fontSize: TYPOGRAPHY.xs, color: COLORS.textSecondary, marginTop: 2 },
  readyBadge:  { paddingHorizontal: SPACING.md, paddingVertical: 6, borderRadius: RADIUS.full },
  readyText:   { fontSize: TYPOGRAPHY.xs, fontWeight: TYPOGRAPHY.bold },

  caseSelectorScroll:   { flexGrow: 0, borderBottomWidth: 1, borderBottomColor: COLORS.border, backgroundColor: COLORS.white },
  caseSelectorContent:  { paddingHorizontal: SPACING.base, paddingVertical: SPACING.sm, gap: SPACING.sm, flexDirection: 'row' },
  caseSelector:         { alignItems: 'center', paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, borderRadius: RADIUS.lg, backgroundColor: COLORS.surfaceAlt, borderWidth: 1.5, borderColor: COLORS.border, gap: 5, minWidth: 90 },
  caseSelectorActive:   { backgroundColor: COLORS.white, borderColor: COLORS.primary, borderWidth: 2 },
  caseSelTop:           { flexDirection: 'row', alignItems: 'center', gap: 5 },
  caseSelDot:           { width: 8, height: 8, borderRadius: 4, flexShrink: 0 },
  caseSelId:            { fontSize: TYPOGRAPHY.sm, color: COLORS.textSecondary, fontWeight: TYPOGRAPHY.medium },
  caseSelIdActive:      { color: COLORS.text, fontWeight: TYPOGRAPHY.bold },
  caseSelBadge:         { paddingHorizontal: 8, paddingVertical: 2, borderRadius: RADIUS.full },
  caseSelBadgeText:     { fontSize: 10, fontWeight: TYPOGRAPHY.bold },

  patientCard:     { backgroundColor: COLORS.white, borderRadius: RADIUS.lg, padding: SPACING.md, borderWidth: 1, borderColor: COLORS.border, borderLeftWidth: 4, marginBottom: SPACING.md, ...SHADOWS.sm },
  patientCardRow:  { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: SPACING.sm },
  patientId:       { fontSize: TYPOGRAPHY.lg, fontWeight: TYPOGRAPHY.bold, color: COLORS.text },
  patientLocation: { fontSize: TYPOGRAPHY.sm, color: COLORS.textSecondary, marginTop: 2 },
  patientStats:    { alignItems: 'flex-end' },
  patientSev:      { fontSize: TYPOGRAPHY.xl, fontWeight: TYPOGRAPHY.bold },
  patientBlood:    { fontSize: TYPOGRAPHY.sm, color: COLORS.textSecondary },
  patientInjuries: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  injuryPill:      { backgroundColor: COLORS.emergencyLight, paddingHorizontal: 8, paddingVertical: 3, borderRadius: RADIUS.full },
  injuryText:      { fontSize: 10, color: COLORS.emergencyDark, fontWeight: TYPOGRAPHY.medium },

  progressSection:  { marginBottom: SPACING.md },
  progressLabelRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  progressLabel:    { fontSize: TYPOGRAPHY.sm, fontWeight: TYPOGRAPHY.medium, color: COLORS.text },
  progressPct:      { fontSize: TYPOGRAPHY.sm, fontWeight: TYPOGRAPHY.bold, color: COLORS.primary },
  progressBar:      { height: 8, backgroundColor: COLORS.surfaceAlt, borderRadius: RADIUS.full, overflow: 'hidden' },
  progressFill:     { height: 8, borderRadius: RADIUS.full },

  sectionLabel: { fontSize: TYPOGRAPHY.xs, fontWeight: TYPOGRAPHY.semibold, color: COLORS.textSecondary, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: SPACING.md },

  prepCard:     { backgroundColor: COLORS.white, borderRadius: RADIUS.lg, padding: SPACING.md, flexDirection: 'row', alignItems: 'center', gap: SPACING.md, marginBottom: SPACING.md, borderWidth: 1, borderColor: COLORS.border, ...SHADOWS.sm },
  prepCardDone: { backgroundColor: COLORS.primaryLight, borderColor: COLORS.primaryMid },
  prepIconWrap: { width: 48, height: 48, borderRadius: RADIUS.md, justifyContent: 'center', alignItems: 'center', flexShrink: 0 },
  prepInfo:     { flex: 1, gap: 4 },
  prepLabel:    { fontSize: TYPOGRAPHY.base, fontWeight: TYPOGRAPHY.semibold, color: COLORS.text },
  prepLabelDone:{ color: COLORS.primaryDark },
  prepDesc:     { fontSize: TYPOGRAPHY.xs, color: COLORS.textSecondary, lineHeight: 16 },
  urgencyPill:  { alignSelf: 'flex-start', paddingHorizontal: 7, paddingVertical: 2, borderRadius: RADIUS.full },
  urgencyText:  { fontSize: 10, fontWeight: TYPOGRAPHY.semibold },
  checkCircle:  { width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: COLORS.border, justifyContent: 'center', alignItems: 'center', flexShrink: 0 },
  checkCircleDone:{ backgroundColor: COLORS.primary, borderColor: COLORS.primary },

  allDoneBanner: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, backgroundColor: COLORS.primaryLight, borderRadius: RADIUS.xl, padding: SPACING.lg, marginTop: SPACING.md, borderWidth: 1, borderColor: COLORS.primaryMid },
  allDoneTitle:  { fontSize: TYPOGRAPHY.base, fontWeight: TYPOGRAPHY.bold, color: COLORS.primaryDark },
  allDoneSub:    { fontSize: TYPOGRAPHY.sm, color: COLORS.primaryDeep, marginTop: 2 },
});
