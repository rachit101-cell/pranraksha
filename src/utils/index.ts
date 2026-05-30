// src/utils/index.ts

import { CrashEvent, MISTReport, InjuryProbabilities } from '../types';

// ─── Geo utils ────────────────────────────────────────────────
export function haversineKm(
  lat1: number, lng1: number,
  lat2: number, lng2: number,
): number {
  const R    = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a    =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function toRad(deg: number) { return (deg * Math.PI) / 180; }

// ─── Time formatters ──────────────────────────────────────────
export function formatETA(minutes: number): string {
  if (minutes <= 0) return 'Arriving now';
  if (minutes < 1)  return `${Math.round(minutes * 60)}s`;
  return `${Math.round(minutes)} min`;
}

export function formatCountdown(seconds: number): string {
  if (seconds <= 0) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export function formatTimestamp(ts: number): string {
  return new Date(ts).toLocaleString('en-IN', {
    day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
  });
}

// ─── Severity helpers ─────────────────────────────────────────
export function severityLabel(score: number): string {
  if (score >= 4.5) return 'Critical';
  if (score >= 3.5) return 'Severe';
  if (score >= 2.5) return 'Moderate';
  if (score >= 1.5) return 'Minor';
  return 'Low';
}

export function topInjury(probs: InjuryProbabilities): string {
  const entries = Object.entries(probs) as [string, number][];
  return entries.sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'general';
}

// ─── iRAD export builder ──────────────────────────────────────
/**
 * Builds an iRAD-compatible incident report from a crash event.
 * Schema matches CoERS RATH platform's accident data format.
 */
export function buildIRADReport(crash: CrashEvent, mist?: MISTReport) {
  return {
    incident_id:     crash.id,
    timestamp:       new Date(crash.detectedAt).toISOString(),
    location: {
      latitude:  crash.location.latitude,
      longitude: crash.location.longitude,
    },
    address:         crash.address,
    severity_score:  crash.severityScore,
    delta_v_kmph:    crash.deltaV,
    airbag_deployed: crash.airbagDeployed,
    injury_probabilities: crash.injuryProbabilities,
    vitals_at_crash: {
      heart_rate: crash.wearableHR ?? null,
      spo2:       crash.wearableSpO2 ?? null,
    },
    mist_report:     mist ?? null,
    data_source:     'PranRaksha-v1.0',
    auto_generated:  true,
    export_timestamp: new Date().toISOString(),
  };
}

// ─── Language detection ───────────────────────────────────────
const HINDI_PATTERN   = /[\u0900-\u097F]/;
const TAMIL_PATTERN   = /[\u0B80-\u0BFF]/;
const TELUGU_PATTERN  = /[\u0C00-\u0C7F]/;
const KANNADA_PATTERN = /[\u0C80-\u0CFF]/;
const MARATHI_PATTERN = /[\u0900-\u097F].*[मणबढ]/;
const BENGALI_PATTERN = /[\u0980-\u09FF]/;

export function detectLanguage(text: string): string {
  if (TAMIL_PATTERN.test(text))   return 'ta';
  if (TELUGU_PATTERN.test(text))  return 'te';
  if (KANNADA_PATTERN.test(text)) return 'kn';
  if (BENGALI_PATTERN.test(text)) return 'bn';
  if (HINDI_PATTERN.test(text))   return 'hi';
  return 'en';
}

// ─── Color utils ──────────────────────────────────────────────
export function hexWithOpacity(hex: string, opacity: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${opacity})`;
}
