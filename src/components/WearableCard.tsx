// src/components/WearableCard.tsx
import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, Animated, TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS, SHADOWS } from '../theme';
import { WearableService, WearableVitals, WearableState } from '../services/WearableService';

interface Props {
  onPress?: () => void;
}

export default function WearableCard({ onPress }: Props) {
  const [vitals, setVitals] = useState<WearableVitals>(
    WearableService.getCurrentVitals(),
  );
  const [state, setState] = useState<WearableState>('resting');
  const [showDetail, setShowDetail] = useState(false);

  const heartAnim = useRef(new Animated.Value(1)).current;
  const prevHR    = useRef(vitals.hr);

  useEffect(() => {
    WearableService.subscribe(setVitals);
    const stateInterval = setInterval(() => {
      setState(WearableService.getState());
    }, 2000);
    return () => {
      WearableService.unsubscribe(setVitals);
      clearInterval(stateInterval);
    };
  }, []);

  // Heartbeat animation on HR change
  useEffect(() => {
    if (vitals.hr !== prevHR.current) {
      prevHR.current = vitals.hr;
      Animated.sequence([
        Animated.timing(heartAnim, { toValue: 1.3, duration: 150, useNativeDriver: true }),
        Animated.timing(heartAnim, { toValue: 1.0, duration: 150, useNativeDriver: true }),
      ]).start();
    }
  }, [vitals.hr]);

  const hrColor = vitals.hr > 120 ? COLORS.emergency :
                  vitals.hr > 95  ? COLORS.warning   : COLORS.emergency;

  const spo2Color = vitals.spo2 < 95 ? COLORS.emergency :
                    vitals.spo2 < 97 ? COLORS.warning   : COLORS.primary;

  const stateLabel: Record<WearableState, string> = {
    resting:    'Resting',
    driving:    'Active',
    crash:      'Emergency',
    post_crash: 'Elevated',
  };

  const stateColor: Record<WearableState, string> = {
    resting:    COLORS.primary,
    driving:    COLORS.info,
    crash:      COLORS.emergency,
    post_crash: COLORS.warning,
  };

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={() => setShowDetail(!showDetail)}
      activeOpacity={0.9}
    >
      {/* Header row */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.fitbitIcon}>
            <Text style={styles.fitbitLogo}>f</Text>
          </View>
          <View>
            <Text style={styles.deviceName}>{vitals.deviceName}</Text>
            <View style={styles.statusRow}>
              <View style={[styles.statusDot, { backgroundColor: COLORS.primary }]} />
              <Text style={styles.statusText}>Connected · {stateLabel[state]}</Text>
            </View>
          </View>
        </View>
        <View style={styles.batteryWrap}>
          <Ionicons
            name={vitals.battery > 20 ? 'battery-half' : 'battery-dead'}
            size={16}
            color={vitals.battery > 20 ? COLORS.primary : COLORS.emergency}
          />
          <Text style={styles.batteryText}>{vitals.battery}%</Text>
        </View>
      </View>

      {/* Live vitals */}
      <View style={styles.vitalsRow}>

        {/* Heart rate */}
        <View style={styles.vitalItem}>
          <View style={styles.vitalIconRow}>
            <Animated.View style={{ transform: [{ scale: heartAnim }] }}>
              <Ionicons name="heart" size={16} color={hrColor} />
            </Animated.View>
            <Text style={styles.vitalLabel}>Heart rate</Text>
          </View>
          <Text style={[styles.vitalValue, { color: hrColor }]}>{vitals.hr}</Text>
          <Text style={styles.vitalUnit}>bpm</Text>
        </View>

        <View style={styles.vitalDivider} />

        {/* SpO2 */}
        <View style={styles.vitalItem}>
          <View style={styles.vitalIconRow}>
            <Ionicons name="water" size={16} color={spo2Color} />
            <Text style={styles.vitalLabel}>SpO2</Text>
          </View>
          <Text style={[styles.vitalValue, { color: spo2Color }]}>{vitals.spo2}</Text>
          <Text style={styles.vitalUnit}>%</Text>
        </View>

        <View style={styles.vitalDivider} />

        {/* Skin temp */}
        <View style={styles.vitalItem}>
          <View style={styles.vitalIconRow}>
            <Ionicons name="thermometer" size={16} color={COLORS.warning} />
            <Text style={styles.vitalLabel}>Temp</Text>
          </View>
          <Text style={[styles.vitalValue, { color: COLORS.warning }]}>{vitals.temp}</Text>
          <Text style={styles.vitalUnit}>°C</Text>
        </View>

      </View>

      {/* Expanded detail */}
      {showDetail && (
        <View style={styles.detail}>
          <View style={styles.detailRow}>
            <Ionicons name="footsteps" size={14} color={COLORS.info} />
            <Text style={styles.detailLabel}>Steps today</Text>
            <Text style={styles.detailValue}>{vitals.steps.toLocaleString()}</Text>
          </View>
          <View style={styles.detailRow}>
            <Ionicons name="time" size={14} color={COLORS.textSecondary} />
            <Text style={styles.detailLabel}>Last sync</Text>
            <Text style={styles.detailValue}>Just now</Text>
          </View>
          <View style={styles.detailRow}>
            <Ionicons name="pulse" size={14} color={stateColor[state]} />
            <Text style={styles.detailLabel}>Activity state</Text>
            <View style={[styles.stateBadge, { backgroundColor: stateColor[state] + '18' }]}>
              <Text style={[styles.stateBadgeText, { color: stateColor[state] }]}>
                {stateLabel[state]}
              </Text>
            </View>
          </View>

          {/* Alert if vitals are abnormal */}
          {(vitals.hr > 120 || vitals.spo2 < 95) && (
            <View style={styles.alertRow}>
              <Ionicons name="warning" size={14} color={COLORS.emergencyDark} />
              <Text style={styles.alertText}>
                {vitals.hr > 120
                  ? `Elevated HR detected — ${vitals.hr} bpm`
                  : `Low SpO2 — ${vitals.spo2}%`}
              </Text>
            </View>
          )}
        </View>
      )}

      {/* Expand hint */}
      <View style={styles.expandHint}>
        <Ionicons
          name={showDetail ? 'chevron-up' : 'chevron-down'}
          size={14}
          color={COLORS.textTertiary}
        />
        <Text style={styles.expandHintText}>
          {showDetail ? 'Hide details' : 'Tap for details'}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card:        { backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: SPACING.lg, borderWidth: 1, borderColor: COLORS.border, ...SHADOWS.md },

  header:      { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: SPACING.md },
  headerLeft:  { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  fitbitIcon:  { width: 36, height: 36, borderRadius: 10, backgroundColor: '#00B0B9', justifyContent: 'center', alignItems: 'center' },
  fitbitLogo:  { fontSize: 20, fontWeight: '900', color: COLORS.white, lineHeight: 24 },
  deviceName:  { fontSize: TYPOGRAPHY.base, fontWeight: TYPOGRAPHY.bold, color: COLORS.text },
  statusRow:   { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2 },
  statusDot:   { width: 6, height: 6, borderRadius: 3 },
  statusText:  { fontSize: TYPOGRAPHY.xs, color: COLORS.textSecondary },
  batteryWrap: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  batteryText: { fontSize: TYPOGRAPHY.xs, color: COLORS.textSecondary, fontWeight: TYPOGRAPHY.medium },

  vitalsRow:    { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, padding: SPACING.md },
  vitalItem:    { flex: 1, alignItems: 'center', gap: 3 },
  vitalDivider: { width: 1, height: 44, backgroundColor: COLORS.border },
  vitalIconRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  vitalLabel:   { fontSize: TYPOGRAPHY.xs, color: COLORS.textSecondary },
  vitalValue:   { fontSize: TYPOGRAPHY.xxl, fontWeight: TYPOGRAPHY.bold, lineHeight: 28 },
  vitalUnit:    { fontSize: TYPOGRAPHY.xs, color: COLORS.textSecondary },

  detail:     { marginTop: SPACING.md, gap: SPACING.sm, borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: SPACING.md },
  detailRow:  { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  detailLabel:{ fontSize: TYPOGRAPHY.sm, color: COLORS.textSecondary, flex: 1 },
  detailValue:{ fontSize: TYPOGRAPHY.sm, fontWeight: TYPOGRAPHY.medium, color: COLORS.text },
  stateBadge:     { paddingHorizontal: SPACING.sm, paddingVertical: 3, borderRadius: RADIUS.full },
  stateBadgeText: { fontSize: TYPOGRAPHY.xs, fontWeight: TYPOGRAPHY.semibold },
  alertRow:   { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, backgroundColor: COLORS.emergencyLight, borderRadius: RADIUS.md, padding: SPACING.sm },
  alertText:  { fontSize: TYPOGRAPHY.xs, color: COLORS.emergencyDark, fontWeight: TYPOGRAPHY.medium, flex: 1 },

  expandHint:     { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, marginTop: SPACING.sm },
  expandHintText: { fontSize: TYPOGRAPHY.xs, color: COLORS.textTertiary },
});