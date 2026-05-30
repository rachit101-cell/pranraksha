// src/components/MockMap.tsx
// Expo Go compatible map placeholder — replace with react-native-maps in production build
import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, TYPOGRAPHY, SPACING, RADIUS, SHADOWS } from '../theme';

interface Pin {
  id:    string;
  label: string;
  sub?:  string;
  type:  'crash' | 'ambulance' | 'hospital' | 'police' | 'risk';
  eta?:  string;
}

interface MockMapProps {
  pins?:   Pin[];
  height?: number;
  label?:  string;
}

const PIN_CONFIG = {
  crash:     { color: COLORS.emergency, icon: 'alert-circle'  as const },
  ambulance: { color: COLORS.info,      icon: 'car-sport'     as const },
  hospital:  { color: COLORS.primary,   icon: 'business'      as const },
  police:    { color: COLORS.info,      icon: 'shield'        as const },
  risk:      { color: COLORS.warning,   icon: 'warning'       as const },
};

export default function MockMap({ pins = [], height = 200, label = 'Live map' }: MockMapProps) {
  return (
    <View style={[styles.container, { height }]}>
      {/* Grid background to simulate a map */}
      <View style={styles.grid}>
        {Array.from({ length: 6 }).map((_, i) => (
          <View key={`h${i}`} style={[styles.gridLineH, { top: `${i * 20}%` }]} />
        ))}
        {Array.from({ length: 6 }).map((_, i) => (
          <View key={`v${i}`} style={[styles.gridLineV, { left: `${i * 20}%` }]} />
        ))}
      </View>

      {/* Road lines */}
      <View style={styles.roadH} />
      <View style={styles.roadV} />

      {/* Label */}
      <View style={styles.mapLabel}>
        <View style={styles.liveDot} />
        <Text style={styles.mapLabelText}>{label}</Text>
      </View>

      {/* Pins as floating cards */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.pinsScroll}
        contentContainerStyle={styles.pinsContent}
      >
        {pins.map((pin) => {
          const cfg = PIN_CONFIG[pin.type];
          return (
            <View key={pin.id} style={[styles.pinCard, { borderLeftColor: cfg.color }]}>
              <View style={[styles.pinIcon, { backgroundColor: cfg.color + '18' }]}>
                <Ionicons name={cfg.icon} size={14} color={cfg.color} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.pinLabel} numberOfLines={1}>{pin.label}</Text>
                {pin.sub  && <Text style={styles.pinSub}  numberOfLines={1}>{pin.sub}</Text>}
                {pin.eta  && <Text style={[styles.pinEta, { color: cfg.color }]}>{pin.eta}</Text>}
              </View>
            </View>
          );
        })}
      </ScrollView>

      {/* Expo Go notice */}
      <View style={styles.notice}>
        <Ionicons name="information-circle" size={11} color={COLORS.textTertiary} />
        <Text style={styles.noticeText}>Live map active in production build</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#EEF2F7',
    overflow: 'hidden',
    position: 'relative',
  },
  grid:       { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  gridLineH:  { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: '#D8E2EE' },
  gridLineV:  { position: 'absolute', top: 0, bottom: 0, width: 1, backgroundColor: '#D8E2EE' },
  roadH:      { position: 'absolute', top: '48%', left: 0, right: 0, height: 6, backgroundColor: '#CBD5E1', opacity: 0.7 },
  roadV:      { position: 'absolute', left: '48%', top: 0, bottom: 0, width: 6, backgroundColor: '#CBD5E1', opacity: 0.7 },

  mapLabel:     { position: 'absolute', top: SPACING.sm, left: SPACING.sm, flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(255,255,255,0.92)', paddingHorizontal: SPACING.sm, paddingVertical: 4, borderRadius: RADIUS.full, ...SHADOWS.sm },
  liveDot:      { width: 6, height: 6, borderRadius: 3, backgroundColor: COLORS.primary },
  mapLabelText: { fontSize: TYPOGRAPHY.xs, fontWeight: '600', color: COLORS.text },

  pinsScroll:   { position: 'absolute', bottom: 28, left: 0, right: 0 },
  pinsContent:  { paddingHorizontal: SPACING.sm, gap: SPACING.sm },
  pinCard:      { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, backgroundColor: 'rgba(255,255,255,0.95)', borderRadius: RADIUS.md, padding: SPACING.sm, borderLeftWidth: 3, minWidth: 160, ...SHADOWS.sm },
  pinIcon:      { width: 26, height: 26, borderRadius: RADIUS.sm, justifyContent: 'center', alignItems: 'center', flexShrink: 0 },
  pinLabel:     { fontSize: TYPOGRAPHY.xs, fontWeight: '600', color: COLORS.text },
  pinSub:       { fontSize: 10, color: COLORS.textSecondary },
  pinEta:       { fontSize: 10, fontWeight: '700', marginTop: 1 },

  notice:     { position: 'absolute', bottom: 5, right: SPACING.sm, flexDirection: 'row', alignItems: 'center', gap: 3 },
  noticeText: { fontSize: 9, color: COLORS.textTertiary },
});