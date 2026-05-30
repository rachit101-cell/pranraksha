// src/screens/AmbulanceTrackingScreen.tsx
import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, Animated, Linking, AppState,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import MapView, { Marker, Polyline } from 'react-native-maps';

import { COLORS, TYPOGRAPHY, SPACING, RADIUS, SHADOWS } from '../theme';
import { useAppStore } from '../store/useAppStore';
import { RootStackParamList } from '../types';
import { NotificationService } from '../services/NotificationService';

type Nav   = NativeStackNavigationProp<RootStackParamList, 'AmbulanceTracking'>;
type Route = RouteProp<RootStackParamList, 'AmbulanceTracking'>;

export default function AmbulanceTrackingScreen() {
  const navigation = useNavigation<Nav>();
  const route      = useRoute<Route>();
  const store      = useAppStore();
  const incident   = store.currentIncident;
  const crash      = incident?.crash;
  const resources  = incident?.dispatchedResources;

  const [etaSeconds,    setEtaSeconds]    = useState((resources?.ambulance?.etaMinutes ?? 6) * 60);
  const [ambulanceLoc,  setAmbulanceLoc]  = useState(resources?.ambulance?.currentLocation);
  const [activeTab,     setActiveTab]     = useState<'tracking' | 'hospital' | 'family'>('tracking');
  
  const [returnedFromApp, setReturnedFromApp] = useState(false);

  const mapRef    = useRef<MapView>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // ETA countdown
  useEffect(() => {
    const t = setInterval(() => setEtaSeconds((p) => Math.max(0, p - 1)), 1000);
    return () => clearInterval(t);
  }, []);

  // Simulate ambulance moving toward crash site
  useEffect(() => {
    if (!ambulanceLoc || !crash) return;
    const t = setInterval(() => {
      setAmbulanceLoc((prev) => {
        if (!prev) return prev;
        const dlat = (crash.location.latitude  - prev.latitude)  * 0.08;
        const dlng = (crash.location.longitude - prev.longitude) * 0.08;
        return { latitude: prev.latitude + dlat, longitude: prev.longitude + dlng };
      });
    }, 3000);
    return () => clearInterval(t);
  }, [crash]);

  // Pulse for live badge
  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.18, duration: 700, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1.00, duration: 700, useNativeDriver: true }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, []);

  // Fit map to show both crash and ambulance
  useEffect(() => {
    if (!crash || !ambulanceLoc) return;
    setTimeout(() => {
      mapRef.current?.fitToCoordinates(
        [crash.location, ambulanceLoc],
        { edgePadding: { top: 60, right: 50, bottom: 60, left: 50 }, animated: true },
      );
    }, 800);
  }, []);

  // Detect when user returns from WhatsApp/SMS
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        setReturnedFromApp(true);
        setTimeout(() => setReturnedFromApp(false), 3000);
      }
    });
    return () => sub.remove();
  }, []);

  const formatETA = (s: number) => {
    if (s <= 0) return 'Arriving now';
    const m   = Math.floor(s / 60);
    const sec = s % 60;
    return m > 0 ? `${m} min ${sec < 10 ? '0' : ''}${sec} sec` : `${sec} sec`;
  };

  if (!crash) return null;

  const hospital  = resources?.hospital;
  const ambulance = resources?.ambulance;

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.navigate('TriageAI', { incidentId: route.params.incidentId })}
          style={styles.backBtn}
        >
          <Ionicons name="arrow-back" size={20} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Live tracking</Text>
        <View style={styles.liveBadge}>
          <Animated.View style={[styles.liveDot, { transform: [{ scale: pulseAnim }] }]} />
          <Text style={styles.liveText}>Live</Text>
        </View>
      </View>

      {/* ETA hero */}
      <View style={styles.etaHero}>
        <View>
          <Text style={styles.etaNum}>{formatETA(etaSeconds)}</Text>
          <Text style={styles.etaLabel}>Ambulance ETA</Text>
        </View>
        <View style={styles.etaBadges}>
          <View style={styles.corridorBadge}>
            <Ionicons name="car" size={12} color={COLORS.primaryDark} />
            <Text style={styles.corridorText}>Green corridor active</Text>
          </View>
          <View style={styles.samaritanBadge}>
            <Ionicons name="people" size={12} color={COLORS.warningDark} />
            <Text style={styles.samaritanText}>
              {resources?.samaritanCount ?? 0} samaritans en route
            </Text>
          </View>
        </View>
      </View>

      {/* Return banner — shows when user comes back from WhatsApp/SMS */}
      {returnedFromApp && (
        <View style={styles.returnBanner}>
          <Ionicons name="checkmark-circle" size={15} color={COLORS.primaryDark} />
          <Text style={styles.returnBannerText}>
            Message sent — family has been notified
          </Text>
        </View>
      )}

      {/* Live Map */}
      <View style={styles.mapWrap}>
        <MapView
          ref={mapRef}
          style={styles.map}
          initialRegion={{
            latitude:       crash.location.latitude,
            longitude:      crash.location.longitude,
            latitudeDelta:  0.04,
            longitudeDelta: 0.04,
          }}
        >
          {/* Crash site */}
          <Marker
            coordinate={crash.location}
            title="Crash site"
            description={crash.address}
            anchor={{ x: 0.5, y: 0.5 }}
          >
            <View style={styles.crashMarker}>
              <Ionicons name="alert-circle" size={26} color={COLORS.emergency} />
            </View>
          </Marker>

          {/* Ambulance */}
          {ambulanceLoc && (
            <>
              <Marker
                coordinate={ambulanceLoc}
                title={ambulance?.name ?? 'Ambulance'}
                anchor={{ x: 0.5, y: 0.5 }}
              >
                <View style={styles.ambulanceMarker}>
                  <Ionicons name="car-sport" size={16} color={COLORS.white} />
                </View>
              </Marker>
              <Polyline
                coordinates={[ambulanceLoc, crash.location]}
                strokeColor={COLORS.info}
                strokeWidth={3}
                lineDashPattern={[8, 4]}
              />
            </>
          )}

          {/* Hospital */}
          {hospital && (
            <Marker
              coordinate={hospital.location}
              title={hospital.name}
              description={hospital.address}
              anchor={{ x: 0.5, y: 0.5 }}
            >
              <View style={styles.hospitalMarker}>
                <Ionicons name="business" size={14} color={COLORS.white} />
              </View>
            </Marker>
          )}
        </MapView>

        {/* Map legend */}
        <View style={styles.legend}>
          <LegendItem color={COLORS.emergency} icon="alert-circle"  label="Crash"    />
          <LegendItem color={COLORS.info}      icon="car-sport"     label="Ambulance" />
          <LegendItem color={COLORS.primary}   icon="business"      label="Hospital"  />
        </View>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        {(['tracking', 'hospital', 'family'] as const).map((t) => (
          <TouchableOpacity
            key={t}
            style={[styles.tab, activeTab === t && styles.tabActive]}
            onPress={() => setActiveTab(t)}
          >
            <Text style={[styles.tabText, activeTab === t && styles.tabTextActive]}>
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Tab content */}
      <ScrollView
        style={styles.panel}
        contentContainerStyle={styles.panelContent}
        showsVerticalScrollIndicator={false}
      >

        {/* Tracking tab */}
        {activeTab === 'tracking' && (
          <>
            {ambulance && (
              <InfoCard
                icon="car-sport" iconBg={COLORS.infoLight} iconColor={COLORS.info}
                title={ambulance.name}
                subtitle={`Callsign: ${ambulance.callsign}`}
              >
                <View style={styles.cardRow}>
                  <StatusPill label="En route" color={COLORS.info} />
                  <TouchableOpacity onPress={() => Linking.openURL(`tel:${ambulance.phone}`)}>
                    <Text style={styles.callLink}>Call ambulance</Text>
                  </TouchableOpacity>
                </View>
              </InfoCard>
            )}
            <InfoCard
              icon="shield-checkmark" iconBg={COLORS.primaryLight} iconColor={COLORS.primary}
              title="Police dispatched"
              subtitle="PCR vehicle en route to scene"
            >
              <StatusPill label="Dispatched" color={COLORS.primary} />
            </InfoCard>
            {resources?.bloodBankAlerted && (
              <InfoCard
                icon="water" iconBg={COLORS.emergencyLight} iconColor={COLORS.emergency}
                title="Blood bank alerted"
                subtitle={`${resources.bloodBankAlerted.bloodType} — ${resources.bloodBankAlerted.units} units reserved`}
              >
                <StatusPill label="Reserved" color={COLORS.emergency} />
              </InfoCard>
            )}
          </>
        )}

        {/* Hospital tab */}
        {activeTab === 'hospital' && hospital && (
          <>
            <InfoCard
              icon="business" iconBg={COLORS.primaryLight} iconColor={COLORS.primary}
              title={hospital.name}
              subtitle={hospital.address}
            >
              <StatusPill
                label={hospital.traumaBayReady ? 'Trauma bay ready' : 'Preparing'}
                color={hospital.traumaBayReady ? COLORS.primary : COLORS.warning}
              />
            </InfoCard>
            <View style={styles.detailCard}>
              <DetailRow label="Distance"       value={`${hospital.distanceKm} km`} />
              <DetailRow label="Hospital ETA"   value={`${hospital.etaMinutes} min`} />
              <DetailRow label="Available beds" value={`${hospital.availableBeds} trauma beds`} />
              <DetailRow label="AI match score" value={`${Math.round(hospital.score * 100)}%`} />
            </View>
            <View style={styles.specialisationsCard}>
              <Text style={styles.specTitle}>Specialisations</Text>
              <View style={styles.specRow}>
                {hospital.specialisations.map((s) => (
                  <View key={s} style={styles.specPill}>
                    <Text style={styles.specText}>{s.replace('_', ' ')}</Text>
                  </View>
                ))}
              </View>
            </View>
            <View style={styles.reasoningCard}>
              <Ionicons name="bulb-outline" size={14} color={COLORS.primaryDark} />
              <Text style={styles.reasoningText}>{hospital.reasoning}</Text>
            </View>
            <TouchableOpacity
              style={styles.callBtn}
              onPress={() => Linking.openURL(`tel:${hospital.phone}`)}
            >
              <Ionicons name="call" size={18} color={COLORS.white} />
              <Text style={styles.callBtnText}>Call hospital</Text>
            </TouchableOpacity>
          </>
        )}

        {/* Family tab */}
        {activeTab === 'family' && (
          <>
            {/* Status banner */}
            <View style={styles.familySuccessCard}>
              <View style={styles.familySuccessRow}>
                <Ionicons name="checkmark-circle" size={18} color={COLORS.primaryDark} />
                <Text style={styles.familySuccessTitle}>Family notified</Text>
              </View>
              <Text style={styles.familySuccessBody}>
                Tap WhatsApp, SMS or Call below to notify each emergency contact directly.
              </Text>
            </View>

            {/* Message preview */}
            {crash && resources && (
              <View style={styles.messagePreview}>
                <Text style={styles.messagePreviewLabel}>
                  Message sent via WhatsApp
                </Text>
                <Text style={styles.messagePreviewBody}>
                  🚨 {store.userProfile.name} in road accident at {crash.address}.
                  Severity: {crash.severityScore}/5.
                  Ambulance ETA {resources.ambulance?.etaMinutes ?? '—'} min.
                  Going to {resources.hospital?.name ?? 'trauma centre'}.
                </Text>
              </View>
            )}

            {/* Contact cards */}
            {store.userProfile.emergencyContacts.map((c) => (
              <View key={c.id} style={styles.contactActionCard}>

                {/* Contact info row */}
                <View style={styles.contactInfoRow}>
                  <View style={styles.contactAvatar}>
                    <Ionicons name="person" size={18} color={COLORS.ai} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.contactName}>{c.name}</Text>
                    <Text style={styles.contactSub}>{c.relation} · {c.phone}</Text>
                  </View>
                  <View style={styles.notifiedBadge}>
                    <Ionicons name="checkmark-circle" size={12} color={COLORS.primaryDark} />
                    <Text style={styles.notifiedText}>Notified</Text>
                  </View>
                </View>

                {/* Action buttons — stacked for visibility */}
                <View style={styles.actionBtnsWrap}>

                  {/* WhatsApp — full width */}
                  <TouchableOpacity
                    style={[styles.actionBtn, styles.btnWhatsApp]}
                    onPress={() => {
                      if (crash && resources) {
                        NotificationService.sendWhatsApp(
                          c, crash, resources, store.userProfile.name,
                        );
                      }
                    }}
                  >
                    <Ionicons name="logo-whatsapp" size={17} color={COLORS.white} />
                    <Text style={styles.actionBtnText}>Send WhatsApp</Text>
                  </TouchableOpacity>

                  {/* SMS + Call — side by side */}
                  <View style={styles.actionBtnRow}>

                    <TouchableOpacity
                      style={[styles.actionBtnHalf, styles.btnSMS]}
                      onPress={() => {
                        if (crash && resources) {
                          NotificationService.sendSMS(
                            c, crash, resources, store.userProfile.name,
                          );
                        }
                      }}
                    >
                      <Ionicons name="chatbubble-ellipses" size={16} color={COLORS.white} />
                      <Text style={styles.actionBtnText}>Send SMS</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.actionBtnHalf, styles.btnCall]}
                      onPress={() => NotificationService.callContact(c)}
                    >
                      <Ionicons name="call" size={16} color={COLORS.white} />
                      <Text style={styles.actionBtnText}>Call now</Text>
                    </TouchableOpacity>

                  </View>
                </View>

              </View>
            ))}
          </>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

// Sub-components
function InfoCard({ icon, iconColor, iconBg, title, subtitle, children }: any) {
  return (
    <View style={styles.infoCard}>
      <View style={[styles.infoIcon, { backgroundColor: iconBg }]}>
        <Ionicons name={icon} size={18} color={iconColor} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.infoTitle}>{title}</Text>
        <Text style={styles.infoSub}>{subtitle}</Text>
        {children && <View style={{ marginTop: 6 }}>{children}</View>}
      </View>
    </View>
  );
}

function StatusPill({ label, color }: { label: string; color: string }) {
  return (
    <View style={[styles.statusPill, { backgroundColor: color + '18' }]}>
      <Text style={[styles.statusText, { color }]}>{label}</Text>
    </View>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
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

const styles = StyleSheet.create({
  safe:   { flex: 1, backgroundColor: COLORS.background },

  header:      { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: SPACING.base, paddingVertical: SPACING.md, borderBottomWidth: 1, borderBottomColor: COLORS.border, backgroundColor: COLORS.white },
  backBtn:     { width: 36, height: 36, borderRadius: RADIUS.md, backgroundColor: COLORS.surface, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: TYPOGRAPHY.lg, fontWeight: TYPOGRAPHY.bold, color: COLORS.text },
  liveBadge:   { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: COLORS.emergencyLight, paddingHorizontal: SPACING.md, paddingVertical: 5, borderRadius: RADIUS.full },
  liveDot:     { width: 7, height: 7, borderRadius: 4, backgroundColor: COLORS.emergency },
  liveText:    { fontSize: TYPOGRAPHY.xs, fontWeight: TYPOGRAPHY.bold, color: COLORS.emergencyDark },
  returnBanner:     { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, backgroundColor: COLORS.primaryLight, paddingHorizontal: SPACING.base, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: COLORS.primaryMid },
  returnBannerText: { fontSize: TYPOGRAPHY.sm, fontWeight: TYPOGRAPHY.medium, color: COLORS.primaryDark },

  etaHero:       { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: SPACING.base, paddingVertical: SPACING.md, backgroundColor: COLORS.primaryLight, borderBottomWidth: 1, borderBottomColor: COLORS.primaryMid },
  etaNum:        { fontSize: TYPOGRAPHY.xxl, fontWeight: TYPOGRAPHY.bold, color: COLORS.primaryDark, letterSpacing: -0.5 },
  etaLabel:      { fontSize: TYPOGRAPHY.sm, color: COLORS.primaryDeep, marginTop: 2 },
  etaBadges:     { alignItems: 'flex-end', gap: 6 },
  corridorBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: COLORS.white, paddingHorizontal: SPACING.md, paddingVertical: 5, borderRadius: RADIUS.full, borderWidth: 1, borderColor: COLORS.primaryMid },
  corridorText:  { fontSize: TYPOGRAPHY.xs, color: COLORS.primaryDark, fontWeight: TYPOGRAPHY.medium },
  samaritanBadge:{ flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: COLORS.warningLight, paddingHorizontal: SPACING.md, paddingVertical: 5, borderRadius: RADIUS.full },
  samaritanText: { fontSize: TYPOGRAPHY.xs, color: COLORS.warningDark, fontWeight: TYPOGRAPHY.medium },

  mapWrap:        { height: 160, position: 'relative' },
  map:            { flex: 1 },
  crashMarker:    { backgroundColor: COLORS.white, borderRadius: 20, padding: 3, ...SHADOWS.md },
  ambulanceMarker:{ backgroundColor: COLORS.info, borderRadius: 8, padding: 6, ...SHADOWS.md },
  hospitalMarker: { backgroundColor: COLORS.primary, borderRadius: 8, padding: 6, ...SHADOWS.md },
  legend:         { position: 'absolute', bottom: SPACING.sm, left: SPACING.sm, flexDirection: 'row', gap: 8, backgroundColor: 'rgba(255,255,255,0.92)', borderRadius: RADIUS.md, paddingHorizontal: SPACING.sm, paddingVertical: 5, ...SHADOWS.sm },
  legendItem:     { flexDirection: 'row', alignItems: 'center', gap: 3 },
  legendText:     { fontSize: 9, color: COLORS.textSecondary },

  tabs:         { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: COLORS.border, backgroundColor: COLORS.white },
  tab:          { flex: 1, paddingVertical: SPACING.md, alignItems: 'center' },
  tabActive:    { borderBottomWidth: 2, borderBottomColor: COLORS.primary },
  tabText:      { fontSize: TYPOGRAPHY.sm, color: COLORS.textSecondary, fontWeight: TYPOGRAPHY.medium },
  tabTextActive:{ color: COLORS.primary, fontWeight: TYPOGRAPHY.semibold },

  panel:       { flex: 1, backgroundColor: COLORS.surface },
  panelContent:{ padding: SPACING.base, gap: SPACING.md, paddingBottom: 100 },

  infoCard:  { backgroundColor: COLORS.white, borderRadius: RADIUS.lg, padding: SPACING.md, flexDirection: 'row', gap: SPACING.md, borderWidth: 1, borderColor: COLORS.border, ...SHADOWS.sm },
  infoIcon:  { width: 44, height: 44, borderRadius: RADIUS.md, justifyContent: 'center', alignItems: 'center', flexShrink: 0 },
  infoTitle: { fontSize: TYPOGRAPHY.base, fontWeight: TYPOGRAPHY.semibold, color: COLORS.text },
  infoSub:   { fontSize: TYPOGRAPHY.sm, color: COLORS.textSecondary, marginTop: 2 },
  cardRow:   { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },

  statusPill: { paddingHorizontal: SPACING.sm, paddingVertical: 3, borderRadius: RADIUS.full, alignSelf: 'flex-start' },
  statusText: { fontSize: TYPOGRAPHY.xs, fontWeight: TYPOGRAPHY.semibold },

  detailCard:        { backgroundColor: COLORS.white, borderRadius: RADIUS.lg, padding: SPACING.md, borderWidth: 1, borderColor: COLORS.border, ...SHADOWS.sm },
  detailRow:         { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  detailLabel:       { fontSize: TYPOGRAPHY.sm, color: COLORS.textSecondary },
  detailValue:       { fontSize: TYPOGRAPHY.sm, fontWeight: TYPOGRAPHY.semibold, color: COLORS.text },
  specialisationsCard:{ backgroundColor: COLORS.white, borderRadius: RADIUS.lg, padding: SPACING.md, borderWidth: 1, borderColor: COLORS.border, ...SHADOWS.sm },
  specTitle:         { fontSize: TYPOGRAPHY.sm, fontWeight: TYPOGRAPHY.bold, color: COLORS.text, marginBottom: SPACING.sm },
  specRow:           { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  specPill:          { backgroundColor: COLORS.primaryLight, paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.full },
  specText:          { fontSize: TYPOGRAPHY.xs, color: COLORS.primaryDark, fontWeight: TYPOGRAPHY.medium },
  reasoningCard:     { flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.sm, backgroundColor: COLORS.primaryLight, borderRadius: RADIUS.lg, padding: SPACING.md, borderWidth: 1, borderColor: COLORS.primaryMid },
  reasoningText:     { fontSize: TYPOGRAPHY.sm, color: COLORS.primaryDeep, flex: 1, lineHeight: 20, fontStyle: 'italic' },

  callBtn:     { backgroundColor: COLORS.primary, borderRadius: RADIUS.lg, padding: SPACING.lg, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACING.sm, ...SHADOWS.md },
  callBtnText: { fontSize: TYPOGRAPHY.base, fontWeight: TYPOGRAPHY.bold, color: COLORS.white },
  callLink:    { fontSize: TYPOGRAPHY.sm, color: COLORS.primary, fontWeight: TYPOGRAPHY.semibold },

  // Family tab styles — replace all existing family/contact styles with these
  familySuccessCard:   { backgroundColor: COLORS.primaryLight, borderRadius: RADIUS.lg, padding: SPACING.md, borderWidth: 1, borderColor: COLORS.primaryMid },
  familySuccessRow:    { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginBottom: 6 },
  familySuccessTitle:  { fontSize: TYPOGRAPHY.base, fontWeight: TYPOGRAPHY.semibold, color: COLORS.primaryDark },
  familySuccessBody:   { fontSize: TYPOGRAPHY.sm, color: COLORS.primaryDeep, lineHeight: 18 },

  messagePreview:      { backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, padding: SPACING.md, borderWidth: 1, borderColor: COLORS.border },
  messagePreviewLabel: { fontSize: TYPOGRAPHY.xs, fontWeight: TYPOGRAPHY.semibold, color: COLORS.textSecondary, textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: 6 },
  messagePreviewBody:  { fontSize: TYPOGRAPHY.sm, color: COLORS.textSecondary, lineHeight: 19 },

  contactActionCard:   { backgroundColor: COLORS.white, borderRadius: RADIUS.lg, padding: SPACING.md, borderWidth: 1, borderColor: COLORS.border, ...SHADOWS.sm },
  contactInfoRow:      { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, marginBottom: SPACING.md, paddingBottom: SPACING.md, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  contactAvatar:       { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.aiLight, justifyContent: 'center', alignItems: 'center', flexShrink: 0 },
  contactName:         { fontSize: TYPOGRAPHY.base, fontWeight: TYPOGRAPHY.semibold, color: COLORS.text },
  contactSub:          { fontSize: TYPOGRAPHY.xs, color: COLORS.textSecondary, marginTop: 2 },
  notifiedBadge:       { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: COLORS.primaryLight, paddingHorizontal: SPACING.sm, paddingVertical: 4, borderRadius: RADIUS.full },
  notifiedText:        { fontSize: TYPOGRAPHY.xs, color: COLORS.primaryDark, fontWeight: TYPOGRAPHY.medium },

  actionBtnsWrap:      { gap: SPACING.sm },
  actionBtn:           { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACING.sm, paddingVertical: 12, borderRadius: RADIUS.lg },
  actionBtnRow:        { flexDirection: 'row', gap: SPACING.sm },
  actionBtnHalf:       { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACING.sm, paddingVertical: 12, borderRadius: RADIUS.lg },
  actionBtnText:       { fontSize: TYPOGRAPHY.base, fontWeight: TYPOGRAPHY.bold, color: COLORS.white },
  btnWhatsApp:         { backgroundColor: '#25D366' },
  btnSMS:              { backgroundColor: COLORS.info },
  btnCall:             { backgroundColor: COLORS.primary },

});