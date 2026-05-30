// src/screens/ProfileScreen.tsx
import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Switch, Alert, Linking, Modal, TextInput, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { COLORS, TYPOGRAPHY, SPACING, RADIUS, SHADOWS } from '../theme';
import { useAppStore } from '../store/useAppStore';
import { BloodType } from '../types';
import { buildIRADReport } from '../utils';

const BLOOD_TYPES: BloodType[] = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const SAMARITAN_LEVELS = [
  { level: 0, label: 'New member',    desc: 'Complete training to start responding',   color: COLORS.textTertiary },
  { level: 1, label: 'Samaritan L1', desc: 'Basic first aid certified',               color: COLORS.primary      },
  { level: 2, label: 'Samaritan L2', desc: 'CPR + bleeding control certified',        color: COLORS.info         },
  { level: 3, label: 'Samaritan L3', desc: 'Advanced trauma response certified',      color: COLORS.ai           },
];

export default function ProfileScreen() {
  const store   = useAppStore();
  const profile = store.userProfile;

  const [monitorEnabled,    setMonitorEnabled]    = useState(store.isMonitoring);
  const [wearableEnabled,   setWearableEnabled]   = useState(store.wearableConnected);
  const [samaritanEnabled,  setSamaritanEnabled]  = useState(true);
  const [familyAlerts,      setFamilyAlerts]      = useState(true);
  const [activeSection,     setActiveSection]     = useState<string | null>(null);

  const [showConditionModal, setShowConditionModal] = useState(false);
  const [newCondition,       setNewCondition]       = useState('');

  const [showContactModal,   setShowContactModal]   = useState(false);
  const [newContactName,     setNewContactName]     = useState('');
  const [newContactPhone,    setNewContactPhone]    = useState('');
  const [newContactRelation, setNewContactRelation] = useState('');

  const [showIRADModal, setShowIRADModal] = useState(false);
  const [iradData,      setIradData]      = useState<any>(null);

  const samaritanInfo = SAMARITAN_LEVELS[profile.samaritanLevel];

  const toggleSection = (key: string) =>
    setActiveSection((prev) => (prev === key ? null : key));

  const handleBloodTypeChange = (bt: BloodType) => {
    store.updateUserProfile({ bloodType: bt });
  };

  const handleExportIRAD = () => {
    if (!store.currentIncident) {
      Alert.alert(
        'No active incident',
        'iRAD reports are generated automatically after each crash event.\n\nSimulate a crash from the Guardian screen to generate one.',
      );
      return;
    }
    const report = buildIRADReport(
      store.currentIncident.crash,
      store.currentIncident.triageMist,
    );
    const crash = store.currentIncident.crash;
    setIradData({
      incidentId: report.incident_id,
      address:    crash.address,
      severity:   crash.severityScore,
      head:       Math.round(crash.injuryProbabilities.head  * 100),
      chest:      Math.round(crash.injuryProbabilities.chest * 100),
      limb:       Math.round(crash.injuryProbabilities.limb  * 100),
      roadType: 'Highway',
      timestamp:  new Date(report.timestamp).toLocaleString('en-IN', {
        day:    '2-digit',
        month:  'short',
        year:   'numeric',
        hour:   '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
      deltaV:         crash.deltaV,
      airbagDeployed: crash.airbagDeployed,
    });
    setShowIRADModal(true);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* ── Header ── */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.avatarRing}>
            <Ionicons name="person" size={26} color={COLORS.primary} />
          </View>
          <View>
            <Text style={styles.userName}>{profile.name}</Text>
            <Text style={styles.userPhone}>{profile.phone}</Text>
          </View>
        </View>
        <View style={[styles.levelBadge, { backgroundColor: samaritanInfo.color + '18' }]}>
          <Ionicons name="ribbon" size={14} color={samaritanInfo.color} />
          <Text style={[styles.levelText, { color: samaritanInfo.color }]}>
            {samaritanInfo.label}
          </Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* ── Samaritan progress card ── */}
        <View style={[styles.samaritanCard, { borderColor: samaritanInfo.color + '50' }]}>
          <View style={styles.samaritanTop}>
            <View style={[styles.samaritanIcon, { backgroundColor: samaritanInfo.color + '18' }]}>
              <Ionicons name="shield-checkmark" size={22} color={samaritanInfo.color} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.samaritanTitle}>{samaritanInfo.label}</Text>
              <Text style={styles.samaritanDesc}>{samaritanInfo.desc}</Text>
            </View>
            {profile.certifiedFirstAider && (
              <View style={styles.certBadge}>
                <Ionicons name="medical" size={12} color={COLORS.primaryDark} />
                <Text style={styles.certText}>Certified</Text>
              </View>
            )}
          </View>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, {
              width: `${(profile.samaritanLevel / 3) * 100}%`,
              backgroundColor: samaritanInfo.color,
            }]} />
          </View>
          <Text style={styles.progressNote}>
            Level {profile.samaritanLevel} of 3 · Complete in-app modules to advance
          </Text>
        </View>

        {/* ── Health profile ── */}
        <SectionCard
          title="Health profile"
          icon="heart"
          iconColor={COLORS.emergency}
          iconBg={COLORS.emergencyLight}
          isOpen={activeSection === 'health'}
          onToggle={() => toggleSection('health')}
        >
          <Text style={styles.fieldLabel}>Blood type</Text>
          <View style={styles.bloodTypeRow}>
            {BLOOD_TYPES.map((bt) => (
              <TouchableOpacity
                key={bt}
                style={[
                  styles.bloodTypeBtn,
                  profile.bloodType === bt && { backgroundColor: COLORS.emergencyLight, borderColor: COLORS.emergency },
                ]}
                onPress={() => handleBloodTypeChange(bt)}
              >
                <Text style={[
                  styles.bloodTypeTxt,
                  profile.bloodType === bt && { color: COLORS.emergencyDark, fontWeight: TYPOGRAPHY.bold },
                ]}>
                  {bt}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={[styles.fieldLabel, { marginTop: SPACING.md }]}>Medical conditions</Text>
          {profile.medicalConditions.length > 0
            ? profile.medicalConditions.map((c, i) => (
                <Text key={i} style={styles.conditionTag}>{c}</Text>
              ))
            : <Text style={styles.emptyNote}>No conditions added</Text>
          }
          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => { setNewCondition(''); setShowConditionModal(true); }}
          >
            <Ionicons name="add-circle-outline" size={16} color={COLORS.primary} />
            <Text style={styles.addBtnText}>Add condition</Text>
          </TouchableOpacity>
        </SectionCard>

        {/* ── Emergency contacts ── */}
        <SectionCard
          title={`Emergency contacts (${profile.emergencyContacts.length})`}
          icon="people"
          iconColor={COLORS.info}
          iconBg={COLORS.infoLight}
          isOpen={activeSection === 'contacts'}
          onToggle={() => toggleSection('contacts')}
        >
          {profile.emergencyContacts.map((c) => (
            <View key={c.id} style={styles.contactRow}>
              <View style={styles.contactAvatar}>
                <Ionicons name="person" size={16} color={COLORS.info} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.contactName}>{c.name}</Text>
                <Text style={styles.contactDetail}>{c.relation} · {c.phone}</Text>
              </View>
              <View style={styles.contactActions}>
                <TouchableOpacity onPress={() => Linking.openURL(`tel:${c.phone}`)}>
                  <Ionicons name="call-outline" size={18} color={COLORS.primary} />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => Alert.alert('Remove', `Remove ${c.name}?`, [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Remove', style: 'destructive', onPress: () =>
                    store.updateUserProfile({ emergencyContacts: profile.emergencyContacts.filter((x) => x.id !== c.id) })
                  },
                ])}>
                  <Ionicons name="trash-outline" size={18} color={COLORS.emergency} />
                </TouchableOpacity>
              </View>
            </View>
          ))}
          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => {
              setNewContactName('');
              setNewContactPhone('');
              setNewContactRelation('');
              setShowContactModal(true);
            }}
          >
            <Ionicons name="add-circle-outline" size={16} color={COLORS.primary} />
            <Text style={styles.addBtnText}>Add contact</Text>
          </TouchableOpacity>
        </SectionCard>

        {/* ── App settings ── */}
        <SectionCard
          title="Safety settings"
          icon="settings"
          iconColor={COLORS.ai}
          iconBg={COLORS.aiLight}
          isOpen={activeSection === 'settings'}
          onToggle={() => toggleSection('settings')}
        >
          <ToggleRow
            label="Crash monitoring"
            sub="Sensor-based automatic crash detection"
            value={monitorEnabled}
            onChange={(v: boolean) => { setMonitorEnabled(v); store.setMonitoring(v); }}
          />
          <ToggleRow
            label="Wearable monitoring"
            sub="Link Fitbit / Mi Band / Apple Watch for vitals"
            value={wearableEnabled}
            onChange={(v: boolean) => { setWearableEnabled(v); store.updateWearable(null, null, v); }}
          />
          <ToggleRow
            label="Samaritan mode"
            sub="Receive alerts when accidents occur within 500m"
            value={samaritanEnabled}
            onChange={setSamaritanEnabled}
          />
          <ToggleRow
            label="Family auto-alert"
            sub="Notify emergency contacts immediately on crash"
            value={familyAlerts}
            onChange={setFamilyAlerts}
          />
        </SectionCard>

        {/* ── Data & governance ── */}
        <SectionCard
          title="Data & iRAD export"
          icon="cloud-upload"
          iconColor={COLORS.primary}
          iconBg={COLORS.primaryLight}
          isOpen={activeSection === 'data'}
          onToggle={() => toggleSection('data')}
        >
          <TouchableOpacity style={styles.exportBtn} onPress={handleExportIRAD}>
            <Ionicons name="document-text" size={16} color={COLORS.primaryDark} />
            <View style={{ flex: 1 }}>
              <Text style={styles.exportTitle}>Export to RATH / iRAD</Text>
              <Text style={styles.exportSub}>Auto-submitted after each incident</Text>
            </View>
            <Ionicons name="chevron-forward" size={14} color={COLORS.textTertiary} />
          </TouchableOpacity>
          <View style={styles.dataNote}>
            <Ionicons name="information-circle" size={14} color={COLORS.primaryMid} />
            <Text style={styles.dataNoteText}>
              Every crash event is automatically exported to CoERS RATH in iRAD format.
              No manual action needed.
            </Text>
          </View>
        </SectionCard>

        {/* ── About ── */}
        <View style={styles.aboutCard}>
          <Text style={styles.aboutTitle}>About PranRaksha</Text>
          <AboutRow label="Version"     value="1.0.0" />
          <AboutRow label="AI engine"   value="Groq" />
          <AboutRow label="Data source" value="MoRTH iRAD / NHM HFR" />
          <AboutRow label="Built for"   value="IIT Madras CoERS Hackathon 2026" />
          <TouchableOpacity onPress={() => Linking.openURL('https://coers.iitm.ac.in')} style={styles.aboutLink}>
            <Text style={styles.aboutLinkText}>Visit CoERS — IIT Madras</Text>
            <Ionicons name="open-outline" size={14} color={COLORS.primary} />
          </TouchableOpacity>
        </View>

        <View style={{ height: SPACING.xxxl }} />
        </ScrollView>

        {/* ── Add Medical Condition Modal ── */}
        <Modal visible={showConditionModal} transparent animationType="fade">
          <KeyboardAvoidingView
            style={styles.modalOverlay}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <View style={styles.inputModal}>
              <Text style={styles.inputModalTitle}>Add Medical Condition</Text>

              <Text style={styles.inputModalSub}>
                This will be shared with emergency services on crash detection
              </Text>

              <TextInput
                style={styles.modalInput}
                value={newCondition}
                onChangeText={setNewCondition}
                placeholder="e.g. Diabetes"
                placeholderTextColor={COLORS.textTertiary}
              />

              <View style={styles.modalBtnRow}>
                <TouchableOpacity
                  style={styles.modalCancelBtn}
                  onPress={() => setShowConditionModal(false)}
                >
                  <Text style={styles.modalCancelText}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.modalAddBtn}
                  onPress={() => {
                    if (newCondition.trim()) {
                      store.updateUserProfile({
                        medicalConditions: [
                          ...profile.medicalConditions,
                          newCondition.trim(),
                        ],
                      });
                    }

                    setShowConditionModal(false);
                  }}
                >
                  <Text style={styles.modalAddText}>Add condition</Text>
                </TouchableOpacity>
              </View>
            </View>
          </KeyboardAvoidingView>
        </Modal>

        {/* ── Add Emergency Contact Modal ── */}
        <Modal visible={showContactModal} transparent animationType="fade">
          <KeyboardAvoidingView
            style={styles.modalOverlay}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <View style={styles.inputModal}>
              <Text style={styles.inputModalTitle}>Add Emergency Contact</Text>

              <Text style={styles.inputModalSub}>
                They will be alerted immediately on crash detection
              </Text>

              <TextInput
                style={styles.modalInput}
                value={newContactName}
                onChangeText={setNewContactName}
                placeholder="Full name"
                placeholderTextColor={COLORS.textTertiary}
              />

              <TextInput
                style={styles.modalInput}
                value={newContactPhone}
                onChangeText={setNewContactPhone}
                placeholder="Phone number"
                placeholderTextColor={COLORS.textTertiary}
              />

              <TextInput
                style={styles.modalInput}
                value={newContactRelation}
                onChangeText={setNewContactRelation}
                placeholder="Relation"
                placeholderTextColor={COLORS.textTertiary}
              />

              <View style={styles.modalBtnRow}>
                <TouchableOpacity
                  style={styles.modalCancelBtn}
                  onPress={() => setShowContactModal(false)}
                >
                  <Text style={styles.modalCancelText}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.modalAddBtn}
                  onPress={() => {
                    if (newContactName.trim() && newContactPhone.trim()) {
                      store.updateUserProfile({
                        emergencyContacts: [
                          ...profile.emergencyContacts,
                          {
                            id: `ec-${Date.now()}`,
                            name: newContactName.trim(),
                            phone: newContactPhone.trim(),
                            relation: newContactRelation.trim() || 'Family',
                          },
                        ],
                      });
                    }

                    setShowContactModal(false);
                  }}
                >
                  <Text style={styles.modalAddText}>Add contact</Text>
                </TouchableOpacity>
              </View>
            </View>
          </KeyboardAvoidingView>
        </Modal>

        {/* ── iRAD Export Modal ── */}
        <Modal visible={showIRADModal} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={styles.inputModal}>

              {/* Header */}
              <View style={styles.iradModalHeader}>
                <View style={styles.iradModalIcon}>
                  <Ionicons name="document-text" size={22} color={COLORS.primary} />
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={styles.inputModalTitle}>iRAD Export</Text>
                  <Text style={styles.inputModalSub}>
                    Submitted to CoERS RATH platform
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.iradModalClose}
                  onPress={() => setShowIRADModal(false)}
                >
                  <Ionicons name="close" size={18} color={COLORS.textSecondary} />
                </TouchableOpacity>
              </View>

              {/* Submitted badge */}
              <View style={styles.iradSubmittedBadge}>
                <Ionicons name="checkmark-circle" size={15} color={COLORS.primaryDark} />
                <Text style={styles.iradSubmittedText}>
                  Auto-submitted to CoERS RATH · iRAD v2.1
                </Text>
              </View>

              {/* Incident ID */}
              <View style={styles.iradIdRow}>
                <Text style={styles.iradIdLabel}>Incident ID</Text>

                <Text style={styles.iradIdValue} numberOfLines={1}>
                  {iradData?.incidentId}
                </Text>
              </View>

              {/* Report rows */}
              <View style={styles.iradRows}>
                <IRADDetailRow
                  icon="location"
                  label="Location"
                  value={iradData?.address}
                />

                <IRADDetailRow
                  icon="time"
                  label="Timestamp"
                  value={iradData?.timestamp}
                />

                <IRADDetailRow
                  icon="car-sport"
                  label="Road type"
                  value={iradData?.roadType}
                />

                <IRADDetailRow
                  icon="speedometer"
                  label="Impact ΔV"
                  value={`${iradData?.deltaV ?? '—'} km/h`}
                />

                <IRADDetailRow
                  icon="alert-circle"
                  label="Airbag"
                  value={iradData?.airbagDeployed ? 'Deployed' : 'Not triggered'}
                  valueColor={
                    iradData?.airbagDeployed
                      ? COLORS.emergency
                      : COLORS.textSecondary
                  }
                />
              </View>

              {/* Severity + injury chips */}
              <View style={styles.iradBottomRow}>
                <View
                  style={[
                    styles.iradSevBox,
                    {
                      backgroundColor:
                        (iradData?.severity ?? 0) >= 4
                          ? COLORS.emergencyLight
                          : (iradData?.severity ?? 0) >= 2.5
                          ? COLORS.warningLight
                          : COLORS.primaryLight,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.iradSevNum,
                      {
                        color:
                          (iradData?.severity ?? 0) >= 4
                            ? COLORS.emergencyDark
                            : (iradData?.severity ?? 0) >= 2.5
                            ? COLORS.warningDark
                            : COLORS.primaryDark,
                      },
                    ]}
                  >
                    {iradData?.severity?.toFixed(1)}
                  </Text>

                  <Text style={styles.iradSevLabel}>Severity / 5</Text>
                </View>

                <View style={styles.iradChips}>
                  <InjuryChipSmall
                    label="Head"
                    pct={iradData?.head ?? 0}
                    color={COLORS.warning}
                  />

                  <InjuryChipSmall
                    label="Chest"
                    pct={iradData?.chest ?? 0}
                    color={COLORS.emergency}
                  />

                  <InjuryChipSmall
                    label="Limb"
                    pct={iradData?.limb ?? 0}
                    color={COLORS.info}
                  />
                </View>
              </View>

              {/* Format note */}
              <View style={styles.iradFormatRow}>
                <Ionicons
                  name="code-slash"
                  size={12}
                  color={COLORS.textTertiary}
                />

                <Text style={styles.iradFormatText}>
                  Format: MoRTH iRAD v2.1 · Schema: IISC standard
                </Text>
              </View>

              {/* Close button */}
              <TouchableOpacity
                style={styles.iradCloseBtn}
                onPress={() => setShowIRADModal(false)}
              >
                <Text style={styles.iradCloseBtnText}>Close</Text>
              </TouchableOpacity>

            </View>
          </View>
        </Modal>

        </SafeAreaView>
        );
}

function IRADDetailRow({ icon, label, value, valueColor }: {
  icon: string; label: string; value: string; valueColor?: string;
}) {
  return (
    <View style={iradStyles.row}>
      <Ionicons name={icon as any} size={14} color={COLORS.textSecondary} />
      <Text style={iradStyles.label}>{label}</Text>
      <Text style={[iradStyles.value, valueColor ? { color: valueColor } : {}]}
        numberOfLines={1}
      >
        {value}
      </Text>
    </View>
  );
}

function InjuryChipSmall({ label, pct, color }: {
  label: string; pct: number; color: string;
}) {
  return (
    <View style={[iradStyles.chip, { backgroundColor: color + '15', borderColor: color + '40' }]}>
      <Text style={[iradStyles.chipPct, { color }]}>{pct}%</Text>
      <Text style={iradStyles.chipLabel}>{label}</Text>
    </View>
  );
}

const iradStyles = StyleSheet.create({
  row:       { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  label:     { fontSize: TYPOGRAPHY.sm, color: COLORS.textSecondary, width: 80 },
  value:     { fontSize: TYPOGRAPHY.sm, fontWeight: TYPOGRAPHY.medium, color: COLORS.text, flex: 1, textAlign: 'right' },
  chip:      { flex: 1, alignItems: 'center', paddingVertical: 7, borderRadius: RADIUS.md, borderWidth: 1 },
  chipPct:   { fontSize: TYPOGRAPHY.base, fontWeight: TYPOGRAPHY.bold },
  chipLabel: { fontSize: TYPOGRAPHY.xs, color: COLORS.textSecondary, marginTop: 1 },
});

// ─── Sub-components ───────────────────────────────────────────
function SectionCard({ title, icon, iconColor, iconBg, isOpen, onToggle, children }: any) {
  return (
    <View style={styles.sectionCard}>
      <TouchableOpacity style={styles.sectionHeader} onPress={onToggle} activeOpacity={0.8}>
        <View style={[styles.sectionIcon, { backgroundColor: iconBg }]}>
          <Ionicons name={icon} size={18} color={iconColor} />
        </View>
        <Text style={styles.sectionTitle}>{title}</Text>
        <Ionicons name={isOpen ? 'chevron-up' : 'chevron-down'} size={16} color={COLORS.textSecondary} />
      </TouchableOpacity>
      {isOpen && <View style={styles.sectionBody}>{children}</View>}
    </View>
  );
}

function ToggleRow({ label, sub, value, onChange }: any) {
  return (
    <View style={styles.toggleRow}>
      <View style={{ flex: 1 }}>
        <Text style={styles.toggleLabel}>{label}</Text>
        <Text style={styles.toggleSub}>{sub}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: COLORS.surfaceAlt, true: COLORS.primaryMid }}
        thumbColor={value ? COLORS.primary : COLORS.textTertiary}
      />
    </View>
  );
}

function AboutRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.aboutRow}>
      <Text style={styles.aboutLabel}>{label}</Text>
      <Text style={styles.aboutValue}>{value}</Text>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────
const styles = StyleSheet.create({
  safe:   { flex: 1, backgroundColor: COLORS.background },
  scroll: { paddingHorizontal: SPACING.base, paddingTop: SPACING.sm, paddingBottom: SPACING.xxxl },

  header:      { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: SPACING.base, paddingVertical: SPACING.md, borderBottomWidth: 1, borderBottomColor: COLORS.border, backgroundColor: COLORS.white },
  headerLeft:  { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  avatarRing:  { width: 52, height: 52, borderRadius: 26, backgroundColor: COLORS.primaryLight, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: COLORS.primaryMid },
  userName:    { fontSize: TYPOGRAPHY.lg, fontWeight: TYPOGRAPHY.bold, color: COLORS.text },
  userPhone:   { fontSize: TYPOGRAPHY.sm, color: COLORS.textSecondary, marginTop: 2 },
  levelBadge:  { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: SPACING.md, paddingVertical: 6, borderRadius: RADIUS.full },
  levelText:   { fontSize: TYPOGRAPHY.xs, fontWeight: TYPOGRAPHY.semibold },

  samaritanCard:  { backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: SPACING.lg, marginTop: SPACING.md, marginBottom: SPACING.md, borderWidth: 1.5, ...SHADOWS.sm },
  samaritanTop:   { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, marginBottom: SPACING.md },
  samaritanIcon:  { width: 44, height: 44, borderRadius: RADIUS.md, justifyContent: 'center', alignItems: 'center' },
  samaritanTitle: { fontSize: TYPOGRAPHY.base, fontWeight: TYPOGRAPHY.bold, color: COLORS.text },
  samaritanDesc:  { fontSize: TYPOGRAPHY.sm, color: COLORS.textSecondary, marginTop: 2 },
  certBadge:      { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: COLORS.primaryLight, paddingHorizontal: SPACING.sm, paddingVertical: 4, borderRadius: RADIUS.full },
  certText:       { fontSize: TYPOGRAPHY.xs, color: COLORS.primaryDark, fontWeight: TYPOGRAPHY.medium },
  progressBar:    { height: 6, backgroundColor: COLORS.surfaceAlt, borderRadius: RADIUS.full, overflow: 'hidden', marginBottom: SPACING.sm },
  progressFill:   { height: 6, borderRadius: RADIUS.full },
  progressNote:   { fontSize: TYPOGRAPHY.xs, color: COLORS.textTertiary },

  sectionCard:   { backgroundColor: COLORS.white, borderRadius: RADIUS.xl, marginBottom: SPACING.md, borderWidth: 1, borderColor: COLORS.border, overflow: 'hidden', ...SHADOWS.sm },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, padding: SPACING.lg },
  sectionIcon:   { width: 40, height: 40, borderRadius: RADIUS.md, justifyContent: 'center', alignItems: 'center' },
  sectionTitle:  { flex: 1, fontSize: TYPOGRAPHY.base, fontWeight: TYPOGRAPHY.semibold, color: COLORS.text },
  sectionBody:   { paddingHorizontal: SPACING.lg, paddingBottom: SPACING.lg, borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: SPACING.md },

  fieldLabel:  { fontSize: TYPOGRAPHY.xs, fontWeight: TYPOGRAPHY.semibold, color: COLORS.textSecondary, textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: SPACING.sm },
  bloodTypeRow:{ flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  bloodTypeBtn:{ paddingHorizontal: SPACING.md, paddingVertical: 8, borderRadius: RADIUS.md, borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.surface },
  bloodTypeTxt:{ fontSize: TYPOGRAPHY.sm, color: COLORS.textSecondary },
  conditionTag:{ fontSize: TYPOGRAPHY.sm, color: COLORS.warningDark, backgroundColor: COLORS.warningLight, borderRadius: RADIUS.md, paddingHorizontal: SPACING.md, paddingVertical: 6, marginBottom: SPACING.sm, alignSelf: 'flex-start' },
  emptyNote:   { fontSize: TYPOGRAPHY.sm, color: COLORS.textTertiary, fontStyle: 'italic' },
  addBtn:      { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, paddingTop: SPACING.md },
  addBtnText:  { fontSize: TYPOGRAPHY.sm, color: COLORS.primary, fontWeight: TYPOGRAPHY.medium },

  contactRow:     { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, paddingVertical: SPACING.md, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  contactAvatar:  { width: 36, height: 36, borderRadius: 18, backgroundColor: COLORS.infoLight, justifyContent: 'center', alignItems: 'center' },
  contactName:    { fontSize: TYPOGRAPHY.base, fontWeight: TYPOGRAPHY.medium, color: COLORS.text },
  contactDetail:  { fontSize: TYPOGRAPHY.xs, color: COLORS.textSecondary, marginTop: 2 },
  contactActions: { flexDirection: 'row', gap: SPACING.md },

  toggleRow:   { flexDirection: 'row', alignItems: 'center', paddingVertical: SPACING.md, borderBottomWidth: 1, borderBottomColor: COLORS.border, gap: SPACING.md },
  toggleLabel: { fontSize: TYPOGRAPHY.base, fontWeight: TYPOGRAPHY.medium, color: COLORS.text },
  toggleSub:   { fontSize: TYPOGRAPHY.xs, color: COLORS.textSecondary, marginTop: 2, lineHeight: 16 },

  exportBtn:   { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, paddingVertical: SPACING.md, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  exportTitle: { fontSize: TYPOGRAPHY.base, fontWeight: TYPOGRAPHY.medium, color: COLORS.text },
  exportSub:   { fontSize: TYPOGRAPHY.xs, color: COLORS.textSecondary, marginTop: 2 },
  dataNote:    { flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.sm, marginTop: SPACING.md, backgroundColor: COLORS.primaryLight, borderRadius: RADIUS.md, padding: SPACING.md },
  dataNoteText:{ fontSize: TYPOGRAPHY.xs, color: COLORS.primaryDeep, flex: 1, lineHeight: 17 },

  aboutCard:     { backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: SPACING.lg, marginBottom: SPACING.md, borderWidth: 1, borderColor: COLORS.border, ...SHADOWS.sm },
  aboutTitle:    { fontSize: TYPOGRAPHY.base, fontWeight: TYPOGRAPHY.bold, color: COLORS.text, marginBottom: SPACING.md },
  aboutRow:      { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  aboutLabel:    { fontSize: TYPOGRAPHY.sm, color: COLORS.textSecondary },
  aboutValue:    { fontSize: TYPOGRAPHY.sm, fontWeight: TYPOGRAPHY.medium, color: COLORS.text, maxWidth: '55%', textAlign: 'right' },
  aboutLink:     { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, justifyContent: 'center', marginTop: SPACING.lg },
  aboutLinkText: { fontSize: TYPOGRAPHY.sm, color: COLORS.primary, fontWeight: TYPOGRAPHY.medium },

  modalOverlay:     { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: SPACING.base },
  inputModal:       { backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: SPACING.xl, width: '100%', ...SHADOWS.lg },
  inputModalTitle:  { fontSize: TYPOGRAPHY.xl, fontWeight: TYPOGRAPHY.bold, color: COLORS.text, marginBottom: 4 },
  inputModalSub:    { fontSize: TYPOGRAPHY.sm, color: COLORS.textSecondary, marginBottom: SPACING.lg, lineHeight: 18 },
  inputLabel:       { fontSize: TYPOGRAPHY.sm, fontWeight: TYPOGRAPHY.semibold, color: COLORS.textSecondary, marginBottom: 6, marginTop: SPACING.sm },
  modalInput:       { backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, paddingHorizontal: SPACING.base, paddingVertical: SPACING.md, fontSize: TYPOGRAPHY.base, color: COLORS.text, borderWidth: 1, borderColor: COLORS.border, marginBottom: SPACING.sm },
  modalBtnRow:      { flexDirection: 'row', gap: SPACING.md, marginTop: SPACING.md },
  modalCancelBtn:   { flex: 1, backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, padding: SPACING.md, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border },
  modalCancelText:  { fontSize: TYPOGRAPHY.base, fontWeight: TYPOGRAPHY.medium, color: COLORS.textSecondary },
  modalAddBtn:      { flex: 2, backgroundColor: COLORS.primary, borderRadius: RADIUS.lg, padding: SPACING.md, alignItems: 'center' },
  modalAddText:     { fontSize: TYPOGRAPHY.base, fontWeight: TYPOGRAPHY.bold, color: COLORS.white },

  iradModalHeader:    { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, marginBottom: SPACING.md },
  iradModalIcon:      { width: 44, height: 44, borderRadius: RADIUS.md, backgroundColor: COLORS.primaryLight, justifyContent: 'center', alignItems: 'center' },
  iradModalClose:     { width: 32, height: 32, borderRadius: RADIUS.full, backgroundColor: COLORS.surface, justifyContent: 'center', alignItems: 'center' },
  iradSubmittedBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: COLORS.primaryLight, borderRadius: RADIUS.md, paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, marginBottom: SPACING.md, borderWidth: 1, borderColor: COLORS.primaryMid },
  iradSubmittedText:  { fontSize: TYPOGRAPHY.sm, color: COLORS.primaryDark, fontWeight: TYPOGRAPHY.medium },
  iradIdRow:          { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: COLORS.surface, borderRadius: RADIUS.md, paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, marginBottom: SPACING.sm },
  iradIdLabel:        { fontSize: TYPOGRAPHY.xs, fontWeight: TYPOGRAPHY.semibold, color: COLORS.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5 },
  iradIdValue:        { fontSize: TYPOGRAPHY.xs, fontWeight: TYPOGRAPHY.bold, color: COLORS.primary, fontFamily: 'monospace', flex: 1, textAlign: 'right', marginLeft: SPACING.sm },
  iradRows:           { backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, paddingHorizontal: SPACING.md, marginBottom: SPACING.md },
  iradBottomRow:      { flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.sm },
  iradSevBox:         { width: 80, alignItems: 'center', justifyContent: 'center', borderRadius: RADIUS.lg, paddingVertical: SPACING.sm },
  iradSevNum:         { fontSize: TYPOGRAPHY.xxl, fontWeight: TYPOGRAPHY.bold, lineHeight: 28 },
  iradSevLabel:       { fontSize: TYPOGRAPHY.xs, color: COLORS.textSecondary, marginTop: 2 },
  iradChips:          { flex: 1, flexDirection: 'row', gap: SPACING.sm },
  iradFormatRow:      { flexDirection: 'row', alignItems: 'center', gap: 5, justifyContent: 'center', marginBottom: SPACING.md },
  iradFormatText:     { fontSize: TYPOGRAPHY.xs, color: COLORS.textTertiary },
  iradCloseBtn:       { backgroundColor: COLORS.primary, borderRadius: RADIUS.lg, padding: SPACING.md, alignItems: 'center' },
  iradCloseBtnText:   { fontSize: TYPOGRAPHY.base, fontWeight: TYPOGRAPHY.bold, color: COLORS.white },

});
