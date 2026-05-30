// src/screens/MonitorScreen.tsx
import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import MapView, { Marker, Circle } from 'react-native-maps';
import * as Location from 'expo-location';

import { COLORS, TYPOGRAPHY, SPACING, RADIUS, SHADOWS } from '../theme';
import { useAppStore } from '../store/useAppStore';
import { predictionAPI, resourceAPI } from '../services/api';
import { RiskZone, NearbyResource } from '../types';

type LayerFilter = 'all' | 'risk' | 'hospitals' | 'police';

export default function MonitorScreen() {
  const store  = useAppStore();
  const mapRef = useRef<MapView>(null);

  const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [riskZones,    setRiskZones]    = useState<RiskZone[]>([]);
  const [resources,    setResources]    = useState<NearbyResource[]>([]);
  const [activeLayer,  setActiveLayer]  = useState<LayerFilter>('all');

  const CHENNAI = { latitude: 13.0827, longitude: 80.2707 };

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const loc = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        setUserLocation({ latitude: loc.coords.latitude, longitude: loc.coords.longitude });
      }
      const [zones, res] = await Promise.all([
        predictionAPI.blackspots('chennai', new Date().getHours()),
        resourceAPI.nearby(CHENNAI.latitude, CHENNAI.longitude, ['hospital', 'police']),
      ]);
      setRiskZones(zones);
      setResources(res);
    })();
  }, []);

  const riskColor = (score: number) =>
    score >= 0.70 ? COLORS.emergency :
    score >= 0.45 ? COLORS.warning   : COLORS.primary;

  const filteredResources = resources.filter((r) =>
    activeLayer === 'all'       ? true :
    activeLayer === 'hospitals' ? r.type === 'hospital' :
    activeLayer === 'police'    ? r.type === 'police'   : false,
  );

  const showRisk = activeLayer === 'all' || activeLayer === 'risk';

  const locateMe = () => {
    const center = userLocation ?? CHENNAI;
    mapRef.current?.animateToRegion(
      { ...center, latitudeDelta: 0.02, longitudeDelta: 0.02 },
      500,
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Live risk map</Text>
          <Text style={styles.headerSub}>Chennai zone · Updated now</Text>
        </View>
        <View style={[styles.riskPill, {
          backgroundColor:
            store.currentRiskLevel === 'high'     ? COLORS.emergencyLight :
            store.currentRiskLevel === 'moderate' ? COLORS.warningLight   : COLORS.primaryLight,
        }]}>
          <Text style={[styles.riskPillText, {
            color:
              store.currentRiskLevel === 'high'     ? COLORS.emergencyDark :
              store.currentRiskLevel === 'moderate' ? COLORS.warningDark   : COLORS.primaryDark,
          }]}>
            {store.currentRiskLevel.charAt(0).toUpperCase() + store.currentRiskLevel.slice(1)} risk
          </Text>
        </View>
      </View>

      {/* Layer filters */}
      <View style={styles.filterRow}>
        {([
          { key: 'all',       label: 'All',       icon: 'layers'  },
          { key: 'risk',      label: 'Risk zones', icon: 'warning' },
          { key: 'hospitals', label: 'Hospitals',  icon: 'business'},
          { key: 'police',    label: 'Police',     icon: 'shield'  },
        ] as const).map(({ key, label, icon }) => (
          <TouchableOpacity
            key={key}
            style={[styles.filterBtn, activeLayer === key && styles.filterBtnActive]}
            onPress={() => setActiveLayer(key)}
          >
            <Ionicons
              name={icon}
              size={13}
              color={activeLayer === key ? COLORS.white : COLORS.textSecondary}
            />
            <Text style={[
              styles.filterBtnText,
              activeLayer === key && styles.filterBtnTextActive,
            ]}>
              {label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Map */}
      <View style={styles.mapWrap}>
        <MapView
          ref={mapRef}
          style={styles.map}
          initialRegion={{
            latitude:       CHENNAI.latitude,
            longitude:      CHENNAI.longitude,
            latitudeDelta:  0.15,
            longitudeDelta: 0.15,
          }}
          showsUserLocation
          showsMyLocationButton={false}
        >
          {/* Risk zone circles */}
          {showRisk && riskZones.map((zone) => (
            <React.Fragment key={zone.id}>
              <Circle
                center={zone.location}
                radius={400}
                fillColor={riskColor(zone.riskScore) + '28'}
                strokeColor={riskColor(zone.riskScore) + '99'}
                strokeWidth={1.5}
              />
              <Marker
                coordinate={zone.location}
                anchor={{ x: 0.5, y: 0.5 }}
                title={zone.label}
                description={`Risk: ${Math.round(zone.riskScore * 100)}%`}
              >
                <View style={[styles.riskMarker, { backgroundColor: riskColor(zone.riskScore) }]}>
                  <Text style={styles.riskScore}>{Math.round(zone.riskScore * 100)}</Text>
                </View>
              </Marker>
            </React.Fragment>
          ))}

          {/* Resource markers */}
          {filteredResources.map((r) => (
            <Marker
              key={r.id}
              coordinate={r.location}
              anchor={{ x: 0.5, y: 0.5 }}
              title={r.name}
              description={`${r.distanceKm} km · ${r.etaMinutes} min ETA`}
            >
              <View style={[
                styles.resourceMarker,
                { backgroundColor: r.type === 'hospital' ? COLORS.primary : COLORS.info },
              ]}>
                <Ionicons
                  name={r.type === 'hospital' ? 'business' : 'shield'}
                  size={13}
                  color={COLORS.white}
                />
              </View>
            </Marker>
          ))}
        </MapView>

        {/* Locate me button */}
        <TouchableOpacity style={styles.locateBtn} onPress={locateMe}>
          <Ionicons name="locate" size={20} color={COLORS.primary} />
        </TouchableOpacity>

        {/* Legend */}
        <View style={styles.legend}>
          <LegendItem color={COLORS.emergency} label="High risk" />
          <LegendItem color={COLORS.warning}   label="Moderate"  />
          <LegendItem color={COLORS.primary}   label="Hospital"  />
          <LegendItem color={COLORS.info}      label="Police"    />
        </View>
      </View>

      {/* Stats strip */}
      <View style={styles.statsStrip}>
        <StripStat icon="business-outline"  label="Hospitals"  value={resources.filter(r => r.type === 'hospital').length.toString()} color={COLORS.primary}   />
        <StripStat icon="shield-outline"    label="Police"     value={resources.filter(r => r.type === 'police').length.toString()}   color={COLORS.info}      />
        <StripStat icon="warning-outline"   label="Blackspots" value={riskZones.length.toString()}                                    color={COLORS.emergency} />
        <StripStat icon="people-outline"    label="Samaritans" value={store.nearbySamaritanCount.toString()}                          color={COLORS.warning}   />
      </View>

      {/* Blackspot list */}
      <ScrollView
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.listTitle}>Top blackspots — this hour</Text>
        {riskZones
          .sort((a, b) => b.riskScore - a.riskScore)
          .map((zone) => (
            <TouchableOpacity
              key={zone.id}
              style={styles.zoneCard}
              onPress={() =>
                mapRef.current?.animateToRegion(
                  { ...zone.location, latitudeDelta: 0.015, longitudeDelta: 0.015 },
                  600,
                )
              }
            >
              <View style={[styles.zoneDot, { backgroundColor: riskColor(zone.riskScore) }]} />
              <View style={{ flex: 1 }}>
                <Text style={styles.zoneName}>{zone.label}</Text>
                <Text style={styles.zoneSub}>iRAD verified blackspot · Tap to zoom</Text>
              </View>
              <View style={[styles.riskTag, { backgroundColor: riskColor(zone.riskScore) + '18' }]}>
                <Text style={[styles.riskTagText, { color: riskColor(zone.riskScore) }]}>
                  {Math.round(zone.riskScore * 100)}% risk
                </Text>
              </View>
            </TouchableOpacity>
          ))}

        {filteredResources.length > 0 && activeLayer !== 'risk' && (
          <>
            <Text style={[styles.listTitle, { marginTop: SPACING.lg }]}>Nearby resources</Text>
            {filteredResources.map((r) => (
              <TouchableOpacity
                key={r.id}
                style={styles.zoneCard}
                onPress={() =>
                  mapRef.current?.animateToRegion(
                    { ...r.location, latitudeDelta: 0.015, longitudeDelta: 0.015 },
                    600,
                  )
                }
              >
                <View style={[styles.resourceDot, {
                  backgroundColor: r.type === 'hospital' ? COLORS.primary : COLORS.info,
                }]}>
                  <Ionicons
                    name={r.type === 'hospital' ? 'business' : 'shield'}
                    size={11}
                    color={COLORS.white}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.zoneName}>{r.name}</Text>
                  <Text style={styles.zoneSub}>{r.distanceKm} km · {r.etaMinutes} min ETA</Text>
                </View>
                <View style={[styles.riskTag, {
                  backgroundColor: r.available ? COLORS.primaryLight : COLORS.emergencyLight,
                }]}>
                  <Text style={[styles.riskTagText, {
                    color: r.available ? COLORS.primaryDark : COLORS.emergencyDark,
                  }]}>
                    {r.available ? 'Available' : 'Busy'}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </>
        )}
        <View style={{ height: 80 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <Text style={styles.legendText}>{label}</Text>
    </View>
  );
}

function StripStat({ icon, label, value, color }: any) {
  return (
    <View style={styles.stripStat}>
      <Ionicons name={icon} size={16} color={color} />
      <Text style={[styles.stripVal, { color }]}>{value}</Text>
      <Text style={styles.stripLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },

  header:       { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: SPACING.base, paddingVertical: SPACING.md, borderBottomWidth: 1, borderBottomColor: COLORS.border, backgroundColor: COLORS.white },
  headerTitle:  { fontSize: TYPOGRAPHY.lg, fontWeight: TYPOGRAPHY.bold, color: COLORS.text },
  headerSub:    { fontSize: TYPOGRAPHY.xs, color: COLORS.textSecondary, marginTop: 2 },
  riskPill:     { paddingHorizontal: SPACING.md, paddingVertical: 6, borderRadius: RADIUS.full },
  riskPillText: { fontSize: TYPOGRAPHY.xs, fontWeight: TYPOGRAPHY.semibold },

  filterRow:           { flexDirection: 'row', paddingHorizontal: SPACING.base, paddingVertical: SPACING.sm, gap: SPACING.sm, borderBottomWidth: 1, borderBottomColor: COLORS.border, backgroundColor: COLORS.white },
  filterBtn:           { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingVertical: 7, borderRadius: RADIUS.md, backgroundColor: COLORS.surface },
  filterBtnActive:     { backgroundColor: COLORS.primary },
  filterBtnText:       { fontSize: TYPOGRAPHY.xs, color: COLORS.textSecondary, fontWeight: TYPOGRAPHY.medium },
  filterBtnTextActive: { color: COLORS.white },

  mapWrap:       { height: 260, position: 'relative' },
  map:           { flex: 1 },
  riskMarker:    { width: 32, height: 32, borderRadius: 16, justifyContent: 'center', alignItems: 'center', ...SHADOWS.md },
  riskScore:     { fontSize: TYPOGRAPHY.xs, fontWeight: TYPOGRAPHY.bold, color: COLORS.white },
  resourceMarker:{ width: 28, height: 28, borderRadius: 8, justifyContent: 'center', alignItems: 'center', ...SHADOWS.sm },

  locateBtn: { position: 'absolute', right: SPACING.base, bottom: SPACING.base + 44, width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.white, justifyContent: 'center', alignItems: 'center', ...SHADOWS.md },
  legend:    { position: 'absolute', bottom: SPACING.sm, left: SPACING.sm, flexDirection: 'row', gap: 8, backgroundColor: 'rgba(255,255,255,0.92)', borderRadius: RADIUS.md, paddingHorizontal: SPACING.sm, paddingVertical: 5, ...SHADOWS.sm },
  legendItem:{ flexDirection: 'row', alignItems: 'center', gap: 4 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText:{ fontSize: 9, color: COLORS.textSecondary },

  statsStrip: { flexDirection: 'row', backgroundColor: COLORS.white, borderTopWidth: 1, borderTopColor: COLORS.border, paddingVertical: SPACING.md },
  stripStat:  { flex: 1, alignItems: 'center', gap: 3, borderRightWidth: 1, borderRightColor: COLORS.border },
  stripVal:   { fontSize: TYPOGRAPHY.lg, fontWeight: TYPOGRAPHY.bold },
  stripLabel: { fontSize: 9, color: COLORS.textSecondary, textAlign: 'center' },

  listContent: { padding: SPACING.base },
  listTitle:   { fontSize: TYPOGRAPHY.xs, fontWeight: TYPOGRAPHY.semibold, color: COLORS.textSecondary, textTransform: 'uppercase', letterSpacing: 0.7, marginBottom: SPACING.md },

  zoneCard:    { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white, borderRadius: RADIUS.lg, padding: SPACING.md, marginBottom: SPACING.sm, borderWidth: 1, borderColor: COLORS.border, gap: SPACING.sm, ...SHADOWS.sm },
  zoneDot:     { width: 10, height: 10, borderRadius: 5, flexShrink: 0 },
  resourceDot: { width: 26, height: 26, borderRadius: 7, justifyContent: 'center', alignItems: 'center', flexShrink: 0 },
  zoneName:    { fontSize: TYPOGRAPHY.base, fontWeight: TYPOGRAPHY.medium, color: COLORS.text },
  zoneSub:     { fontSize: TYPOGRAPHY.xs, color: COLORS.textSecondary, marginTop: 2 },
  riskTag:     { paddingHorizontal: SPACING.sm, paddingVertical: 4, borderRadius: RADIUS.full },
  riskTagText: { fontSize: TYPOGRAPHY.xs, fontWeight: TYPOGRAPHY.semibold },
});