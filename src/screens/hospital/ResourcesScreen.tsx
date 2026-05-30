// src/screens/hospital/ResourcesScreen.tsx
import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS, SHADOWS } from '../../theme';
import { HOSPITAL_RESOURCES, HOSPITAL_INFO } from '../../data/hospitalMockData';

export default function ResourcesScreen() {
  const [resources, setResources]   = useState(HOSPITAL_RESOURCES);
  const [lastUpdate, setLastUpdate] = useState(new Date());
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Simulate live resource updates
  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.05, duration: 800, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1.00, duration: 800, useNativeDriver: true }),
      ]),
    );
    anim.start();

    const t = setInterval(() => {
      setLastUpdate(new Date());
    }, 30000);

    return () => { anim.stop(); clearInterval(t); };
  }, []);

  const bedPct   = (resources.traumaBeds.available / resources.traumaBeds.total) * 100;
  const icuPct   = (resources.icu.occupied / resources.icu.total) * 100;
  const bedColor = bedPct > 50 ? COLORS.primary : bedPct > 25 ? COLORS.warning : COLORS.emergency;
  const icuColor = icuPct < 60 ? COLORS.primary : icuPct < 80 ? COLORS.warning  : COLORS.emergency;

  return (
    <SafeAreaView style={styles.safe} edges={[]}>

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Resource Overview</Text>
          <Text style={styles.headerSub}>{HOSPITAL_INFO.name} · {HOSPITAL_INFO.type}</Text>
        </View>
        <View style={styles.syncBadge}>
          <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
            <Ionicons name="sync" size={13} color={COLORS.primaryDark} />
          </Animated.View>
          <Text style={styles.syncText}>Live</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* Top stat cards */}
        <View style={styles.statGrid}>
          <StatCard
            icon="bed"
            label="Trauma beds"
            value={`${resources.traumaBeds.available}`}
            sub={`of ${resources.traumaBeds.total} available`}
            color={bedColor}
            bg={bedColor + '15'}
            urgent={resources.traumaBeds.available <= 1}
          />
          <StatCard
            icon="heart-circle"
            label="ICU beds"
            value={`${resources.icu.total - resources.icu.occupied}`}
            sub={`${resources.icu.occupied}/${resources.icu.total} occupied`}
            color={icuColor}
            bg={icuColor + '15'}
            urgent={resources.icu.occupied >= resources.icu.total - 1}
          />
          <StatCard
            icon="car-sport"
            label="Ambulances"
            value={`${resources.activeAmbulances}`}
            sub="active dispatches"
            color={COLORS.info}
            bg={COLORS.infoLight}
            urgent={false}
          />
          <StatCard
            icon="people"
            label="Surgeons"
            value={`${resources.surgeons.available}`}
            sub={`of ${resources.surgeons.total} available`}
            color={resources.surgeons.available > 0 ? COLORS.primary : COLORS.emergency}
            bg={resources.surgeons.available > 0 ? COLORS.primaryLight : COLORS.emergencyLight}
            urgent={resources.surgeons.available === 0}
          />
        </View>

        {/* Capacity bars */}
        <Text style={styles.sectionLabel}>Capacity overview</Text>

        <CapacityBar
          label="Trauma bays"
          icon="bed"
          used={resources.traumaBeds.total - resources.traumaBeds.available}
          total={resources.traumaBeds.total}
          color={bedColor}
        />
        <CapacityBar
          label="ICU"
          icon="heart-circle"
          used={resources.icu.occupied}
          total={resources.icu.total}
          color={icuColor}
        />
        <CapacityBar
          label="Nursing staff on duty"
          icon="people"
          used={resources.nurses.onDuty}
          total={resources.nurses.total}
          color={COLORS.primary}
        />

        {/* Blood inventory */}
        <Text style={styles.sectionLabel}>Blood inventory</Text>
        <View style={styles.bloodCard}>
          <View style={styles.bloodHeader}>
            <Ionicons name="water" size={18} color={COLORS.emergency} />
            <Text style={styles.bloodCardTitle}>Blood bank stock</Text>
            <View style={styles.bloodSourceBadge}>
              <Text style={styles.bloodSourceText}>NBTC linked</Text>
            </View>
          </View>
          <View style={styles.bloodGrid}>
            {resources.blood.map((b) => (
              <BloodUnit key={b.type} type={b.type} units={b.units} />
            ))}
          </View>
          <View style={styles.bloodNote}>
            <Ionicons name="information-circle" size={13} color={COLORS.textTertiary} />
            <Text style={styles.bloodNoteText}>
              Auto-alert sent to blood bank when units drop below 2
            </Text>
          </View>
        </View>

        {/* Staff overview */}
        <Text style={styles.sectionLabel}>Staff on duty</Text>
        <View style={styles.staffCard}>
          <StaffRow role="Emergency physicians" count={2}  total={3} icon="medical"     />
          <StaffRow role="Trauma surgeons"      count={resources.surgeons.available} total={resources.surgeons.total} icon="cut" />
          <StaffRow role="Anaesthesiologists"   count={1}  total={2} icon="fitness"     />
          <StaffRow role="Nursing staff"        count={resources.nurses.onDuty} total={resources.nurses.total} icon="people" />
          <StaffRow role="Radiologists"         count={1}  total={1} icon="scan"        />
        </View>

        {/* iRAD integration note */}
        <View style={styles.iradCard}>
          <View style={styles.iradRow}>
            <Ionicons name="cloud-upload" size={16} color={COLORS.primaryDark} />
            <Text style={styles.iradTitle}>RATH / iRAD Integration</Text>
          </View>
          <Text style={styles.iradBody}>
            All incoming cases are auto-reported to CoERS RATH platform in iRAD format.
            Resource utilisation data contributes to the national road accident analytics pipeline.
          </Text>
          <View style={styles.iradStats}>
            <IRADStat label="Reports today" value="11" />
            <IRADStat label="Avg response"  value="4m 18s" />
            <IRADStat label="RATH synced"   value="100%" />
          </View>
        </View>

        {/* Last updated */}
        <View style={styles.updatedRow}>
          <Ionicons name="time-outline" size={13} color={COLORS.textTertiary} />
          <Text style={styles.updatedText}>
            Last updated: {lastUpdate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </Text>
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Sub-components ───────────────────────────────────────────
function StatCard({ icon, label, value, sub, color, bg, urgent }: any) {
  return (
    <View style={[styles.statCard, { backgroundColor: bg }, urgent && styles.statCardUrgent]}>
      {urgent && <View style={styles.urgentDot} />}
      <Ionicons name={icon} size={22} color={color} />
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statSub}>{sub}</Text>
    </View>
  );
}

function CapacityBar({ label, icon, used, total, color }: any) {
  const pct = Math.round((used / total) * 100);
  return (
    <View style={styles.capBar}>
      <View style={styles.capBarHeader}>
        <View style={styles.capBarLeft}>
          <Ionicons name={icon} size={15} color={color} />
          <Text style={styles.capBarLabel}>{label}</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
          <Text style={[styles.capBarCount, { color, fontWeight: TYPOGRAPHY.bold }]}>{used}</Text>
          <Text style={styles.capBarCount}>/{total}</Text>
        </View>
      </View>
      <View style={styles.capBarBg}>
        <View style={[styles.capBarFill, { width: `${pct}%`, backgroundColor: color }]} />
      </View>
      <Text style={[styles.capBarPct, { color }]}>{pct}% utilised</Text>
    </View>
  );
}

function BloodUnit({ type, units }: { type: string; units: number }) {
  const color = units <= 2 ? COLORS.emergency : units <= 4 ? COLORS.warning : COLORS.primary;
  return (
    <View style={[styles.bloodUnit, { borderColor: color + '40', backgroundColor: color + '0F' }]}>
      <Text style={[styles.bloodType, { color }]}>{type}</Text>
      <Text style={[styles.bloodUnits, { color }]}>{units}</Text>
      <Text style={styles.bloodUnitsLabel}>units</Text>
      {units <= 2 && (
        <View style={styles.bloodLowBadge}>
          <Text style={styles.bloodLowText}>Low</Text>
        </View>
      )}
    </View>
  );
}

function StaffRow({ role, count, total, icon }: any) {
  const color = count === 0 ? COLORS.emergency : count < total ? COLORS.warning : COLORS.primary;
  return (
    <View style={styles.staffRow}>
      <Ionicons name={icon} size={15} color={color} />
      <Text style={styles.staffRole}>{role}</Text>
      <View style={[styles.staffCount, { backgroundColor: color + '15' }]}>
        <Text style={[styles.staffCountText, { color }]}>{count}/{total}</Text>
      </View>
    </View>
  );
}

function IRADStat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.iradStat}>
      <Text style={styles.iradStatValue}>{value}</Text>
      <Text style={styles.iradStatLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe:   { flex: 1, backgroundColor: COLORS.background },
  scroll: { paddingHorizontal: SPACING.base, paddingTop: SPACING.md },

  header:       { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: SPACING.base, paddingVertical: SPACING.md, borderBottomWidth: 1, borderBottomColor: COLORS.border, backgroundColor: COLORS.white },
  headerTitle:  { fontSize: TYPOGRAPHY.lg, fontWeight: TYPOGRAPHY.bold, color: COLORS.text },
  headerSub:    { fontSize: TYPOGRAPHY.xs, color: COLORS.textSecondary, marginTop: 2 },
  syncBadge:    { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: COLORS.primaryLight, paddingHorizontal: SPACING.md, paddingVertical: 6, borderRadius: RADIUS.full },
  syncText:     { fontSize: TYPOGRAPHY.xs, fontWeight: TYPOGRAPHY.bold, color: COLORS.primaryDark },

  sectionLabel: { fontSize: TYPOGRAPHY.xs, fontWeight: TYPOGRAPHY.semibold, color: COLORS.textSecondary, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: SPACING.md, marginTop: SPACING.md },

  statGrid:      { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm, marginBottom: SPACING.sm },
  statCard:      { width: '47%', borderRadius: RADIUS.lg, padding: SPACING.md, gap: 4, position: 'relative', borderWidth: 1, borderColor: 'transparent', ...SHADOWS.sm },
  statCardUrgent:{ borderColor: COLORS.emergency + '50' },
  urgentDot:     { position: 'absolute', top: 8, right: 8, width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.emergency },
  statValue:     { fontSize: TYPOGRAPHY.xxxl, fontWeight: TYPOGRAPHY.bold, lineHeight: 36 },
  statLabel:     { fontSize: TYPOGRAPHY.sm, fontWeight: TYPOGRAPHY.semibold, color: COLORS.text },
  statSub:       { fontSize: TYPOGRAPHY.xs, color: COLORS.textSecondary },

  capBar:       { backgroundColor: COLORS.white, borderRadius: RADIUS.lg, padding: SPACING.md, marginBottom: SPACING.sm, borderWidth: 1, borderColor: COLORS.border, ...SHADOWS.sm },
  capBarHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  capBarLeft:   { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  capBarLabel:  { fontSize: TYPOGRAPHY.base, fontWeight: TYPOGRAPHY.medium, color: COLORS.text },
  capBarCount:  { fontSize: TYPOGRAPHY.base, color: COLORS.textSecondary },
  capBarBg:     { height: 8, backgroundColor: COLORS.surfaceAlt, borderRadius: RADIUS.full, overflow: 'hidden', marginBottom: 4 },
  capBarFill:   { height: 8, borderRadius: RADIUS.full },
  capBarPct:    { fontSize: TYPOGRAPHY.xs, fontWeight: TYPOGRAPHY.medium },

  bloodCard:       { backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: SPACING.lg, borderWidth: 1, borderColor: COLORS.border, marginBottom: SPACING.sm, ...SHADOWS.sm },
  bloodHeader:     { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginBottom: SPACING.md },
  bloodCardTitle:  { fontSize: TYPOGRAPHY.base, fontWeight: TYPOGRAPHY.bold, color: COLORS.text, flex: 1 },
  bloodSourceBadge:{ backgroundColor: COLORS.primaryLight, paddingHorizontal: 8, paddingVertical: 3, borderRadius: RADIUS.full },
  bloodSourceText: { fontSize: TYPOGRAPHY.xs, color: COLORS.primaryDark, fontWeight: TYPOGRAPHY.medium },
  bloodGrid:       { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm, marginBottom: SPACING.md },
  bloodUnit:       { width: '18%', alignItems: 'center', borderRadius: RADIUS.md, padding: SPACING.sm, borderWidth: 1, position: 'relative', minWidth: 56 },
  bloodType:       { fontSize: TYPOGRAPHY.base, fontWeight: TYPOGRAPHY.bold },
  bloodUnits:      { fontSize: TYPOGRAPHY.xxl, fontWeight: TYPOGRAPHY.bold, lineHeight: 28 },
  bloodUnitsLabel: { fontSize: 9, color: COLORS.textSecondary },
  bloodLowBadge:   { position: 'absolute', top: -4, right: -4, backgroundColor: COLORS.emergency, paddingHorizontal: 5, paddingVertical: 1, borderRadius: RADIUS.full },
  bloodLowText:    { fontSize: 9, color: COLORS.white, fontWeight: TYPOGRAPHY.bold },
  bloodNote:       { flexDirection: 'row', alignItems: 'center', gap: 5 },
  bloodNoteText:   { fontSize: TYPOGRAPHY.xs, color: COLORS.textTertiary, flex: 1 },

  staffCard:   { backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: SPACING.lg, borderWidth: 1, borderColor: COLORS.border, marginBottom: SPACING.sm, ...SHADOWS.sm },
  staffRow:    { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  staffRole:   { fontSize: TYPOGRAPHY.base, color: COLORS.text, flex: 1 },
  staffCount:  { paddingHorizontal: SPACING.sm, paddingVertical: 3, borderRadius: RADIUS.full },
  staffCountText:{ fontSize: TYPOGRAPHY.sm, fontWeight: TYPOGRAPHY.bold },

  iradCard:  { backgroundColor: COLORS.primaryLight, borderRadius: RADIUS.xl, padding: SPACING.lg, borderWidth: 1, borderColor: COLORS.primaryMid, marginBottom: SPACING.sm },
  iradRow:   { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginBottom: 8 },
  iradTitle: { fontSize: TYPOGRAPHY.base, fontWeight: TYPOGRAPHY.bold, color: COLORS.primaryDark },
  iradBody:  { fontSize: TYPOGRAPHY.sm, color: COLORS.primaryDeep, lineHeight: 19, marginBottom: SPACING.md },
  iradStats: { flexDirection: 'row', gap: SPACING.md },
  iradStat:  { flex: 1, alignItems: 'center', backgroundColor: COLORS.white, borderRadius: RADIUS.md, padding: SPACING.md },
  iradStatValue:{ fontSize: TYPOGRAPHY.lg, fontWeight: TYPOGRAPHY.bold, color: COLORS.primaryDark },
  iradStatLabel:{ fontSize: TYPOGRAPHY.xs, color: COLORS.textSecondary, marginTop: 2 },

  updatedRow:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: SPACING.md },
  updatedText: { fontSize: TYPOGRAPHY.xs, color: COLORS.textTertiary },
});
